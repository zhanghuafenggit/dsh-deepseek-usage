/**
 * Host half of the DeepSeek usage dashboard.
 *
 * It serves a small same-origin summary endpoint consumed by the sidebar card:
 *   GET /dsh-deepseek-usage/summary[?refresh=1]
 *
 * Balance: DSH credentials first (DEEPSEEK_API_KEY), then the signed-in
 * DeepSeek account service. Token usage: persisted session logs opened through
 * sessionPersistence; all providers count toward tokens. Cost: official
 * DeepSeek peak/off-peak prices applied to each provider-reported usage sample.
 */
import fs from 'node:fs'
import {
  dayInfo,
  summarizeSessionDay,
  mergeSessionSummary,
  emptyAggregate,
} from './usage-core.js'

export const inject = ['webServer', 'sessionPersistence']

const ROUTE = '/dsh-deepseek-usage/summary'
const BALANCE_TTL_MS = 20_000
const BALANCE_TIMEOUT_MS = 9_000
const USAGE_TTL_MS = 1_500
const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
}

function shortError(error) {
  if (error?.name === 'TimeoutError') return '请求超时'
  if (/^HTTP [45]\d{2}$/.test(error?.message)) return error.message
  return '读取失败，请检查权限或网络后重试'
}

function balanceFailure(apiKeyState, apiKeyError, accountState, accountError) {
  const parts = []
  if (apiKeyState === 'missing') parts.push('未配置 DEEPSEEK_API_KEY')
  if (apiKeyState === 'failed') parts.push('API Key 余额请求失败: ' + shortError(apiKeyError))
  if (accountState === 'missing') parts.push('未登录 DeepSeek 账号')
  if (accountState === 'failed') parts.push('账号余额读取失败: ' + shortError(accountError))
  if (accountState === 'unavailable') parts.push('当前 DSH 不提供 DeepSeek 账号服务')
  const noCredential = apiKeyState === 'missing' && accountState !== 'failed'
  return {
    ok: false,
    error: noCredential ? 'no-credentials' : 'balance-failed',
    detail: parts.join('；').slice(0, 400),
  }
}

/** 选择该账号币种的钱包总额（优先有余额的 CNY 钱包）。 */
function pickWalletTotal(wallets) {
  const usable = (Array.isArray(wallets) ? wallets : []).filter(wallet => wallet && Number.isFinite(Number(wallet.balance)))
  if (usable.length === 0) return null
  const currencyOf = wallet => String(wallet.currency || 'CNY').toUpperCase()
  const nonZero = usable.filter(wallet => Number(wallet.balance) > 0)
  const chosen = nonZero.find(wallet => currencyOf(wallet) === 'CNY') || nonZero[0]
    || usable.find(wallet => currencyOf(wallet) === 'CNY') || usable[0]
  const currency = currencyOf(chosen)
  const total = usable
    .filter(wallet => currencyOf(wallet) === currency)
    .reduce((sum, wallet) => sum + Number(wallet.balance), 0)
  return { total: Number(total.toFixed(6)), currency }
}

export function apply(ctx) {
  const sessionCache = new Map()
  let sessionDayKey = ''
  let balanceCache = null
  let balancePending = null
  let usageCache = null
  let usagePending = null

  async function fetchApiKeyBalance(apiKey) {
    const response = await fetch('https://api.deepseek.com/user/balance', {
      headers: { Accept: 'application/json', Authorization: 'Bearer ' + apiKey },
      signal: AbortSignal.timeout(BALANCE_TIMEOUT_MS),
      redirect: 'error',
    })
    if (!response.ok) throw new Error('HTTP ' + response.status)
    const payload = await response.json()
    const infos = Array.isArray(payload && payload.balance_infos) ? payload.balance_infos : []
    if (infos.length === 0) throw new Error('余额响应中没有 balance_infos')
    const chosen = infos.find(info => info && info.currency === 'CNY')
      || infos.find(info => info && Number(info.total_balance) > 0)
      || infos[0]
    const total = Number(chosen && chosen.total_balance)
    if (!chosen || !Number.isFinite(total)) throw new Error('余额响应结构异常')
    return {
      ok: true,
      totalBalance: total,
      currency: String(chosen.currency || 'CNY').toUpperCase(),
      source: 'api-key',
      isAvailable: typeof payload.is_available === 'boolean' ? payload.is_available : null,
      fetchedAt: Date.now(),
    }
  }

  async function fetchAccountBalance() {
    let account = null
    try { account = typeof ctx.get === 'function' ? ctx.get('deepseekAccount') : null } catch { account = null }
    if (!account || typeof account.getBalance !== 'function') return { state: 'unavailable' }
    const result = await account.getBalance({
      version: String(process.env.DSH_CLIENT_VERSION || 'unknown'),
      locale: String(process.env.DSH_LOCALE || 'zh_CN'),
      timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
    })
    if (result == null) return { state: 'missing' }
    if (result.status !== 'ready') return { state: 'failed', error: new Error('账号余额状态: ' + String(result.status)) }
    const normal = pickWalletTotal(result.value)
    const bonus = pickWalletTotal(result.bonusWallets)
    const currency = (normal && normal.total >= 0 ? normal.currency : bonus && bonus.currency) || 'CNY'
    const total = (normal && normal.currency === currency ? normal.total : 0)
      + (bonus && bonus.currency === currency ? bonus.total : 0)
    if (!normal && !bonus) return { state: 'failed', error: new Error('账号未返回任何余额钱包') }
    return {
      state: 'ok',
      value: {
        ok: true,
        totalBalance: Number(total.toFixed(6)),
        currency,
        source: 'account',
        isAvailable: null,
        fetchedAt: Date.now(),
      },
    }
  }

  async function getBalance(force) {
    const now = Date.now()
    if (!force && balanceCache && now - balanceCache.at < BALANCE_TTL_MS) return balanceCache.value
    if (balancePending) return balancePending

    balancePending = (async () => {
      let apiKey = null
      let apiKeyState = 'missing'
      let apiKeyError = null
      let accountState = 'missing'
      let accountError = null

      try {
        const credentials = typeof ctx.get === 'function' ? ctx.get('credentials') : null
        if (credentials && typeof credentials.resolve === 'function') {
          const credential = await credentials.resolve('DEEPSEEK_API_KEY')
          if (credential && credential.value) apiKey = String(credential.value)
        }
      } catch (error) { apiKeyError = error }
      if (!apiKey && process.env.DEEPSEEK_API_KEY) apiKey = process.env.DEEPSEEK_API_KEY

      if (apiKey) {
        apiKeyState = 'failed'
        try {
          const value = await fetchApiKeyBalance(apiKey)
          balanceCache = { at: Date.now(), value }
          return value
        } catch (error) { apiKeyError = error }
      }

      try {
        const account = await fetchAccountBalance()
        accountState = account.state
        if (account.state === 'ok') {
          balanceCache = { at: Date.now(), value: account.value }
          return account.value
        }
        accountError = account.error || null
      } catch (error) {
        accountState = 'failed'
        accountError = error
      }
      return balanceFailure(apiKeyState, apiKeyError, accountState, accountError)
    })().finally(() => { balancePending = null })

    return balancePending
  }

  async function computeUsage(now) {
    const info = dayInfo(now)
    if (info.key !== sessionDayKey) {
      sessionCache.clear()
      sessionDayKey = info.key
    }
    const snapshots = await ctx.sessionPersistence.list()
    const aggregate = emptyAggregate()
    const seen = new Set()
    let unreadable = 0

    for (const snapshot of snapshots) {
      const id = String(snapshot.header.id)
      seen.add(id)
      const file = snapshot.location && snapshot.location.path
      if (file) {
        try {
          if (fs.statSync(file).mtimeMs < info.start) continue
        } catch { /* include it and let open() report a real read error */ }
      }
      const fingerprint = String(snapshot.revision) + '|' + (snapshot.sizeBytes || '') + '|' + (snapshot.eventCount || '')
      const cached = sessionCache.get(id)
      if (cached && cached.day === info.key && cached.fingerprint === fingerprint) {
        mergeSessionSummary(aggregate, cached.summary)
        continue
      }

      let handle = null
      try {
        handle = await ctx.sessionPersistence.open(id, 'read')
        const read = await handle.read(0)
        const summary = summarizeSessionDay(read.events, {
          start: info.start,
          end: info.end,
          inheritedCount: Number(handle.inheritedEventCount) || 0,
        })
        sessionCache.set(id, { day: info.key, fingerprint, summary })
        mergeSessionSummary(aggregate, summary)
      } catch (error) {
        unreadable += 1
        if (cached && cached.day === info.key) mergeSessionSummary(aggregate, cached.summary)
        console.warn('[deepseek-usage] session skipped:', shortError(error))
      } finally {
        if (handle) {
          try { await handle.close() } catch { /* best-effort cleanup */ }
        }
      }
    }

    for (const id of sessionCache.keys()) {
      if (!seen.has(id)) sessionCache.delete(id)
    }

    const allModels = [...aggregate.models.values()]
      .sort((left, right) => right.totalTokens - left.totalTokens)
      .map(row => ({
        provider: row.provider,
        model: row.model,
        totalTokens: row.totalTokens,
        inputTokens: row.inputTokens,
        outputTokens: row.outputTokens,
        cacheReadTokens: row.cacheReadTokens,
        cacheWriteTokens: row.cacheWriteTokens,
        costCny: row.costCny,
        unpricedTokens: row.unpricedTokens,
      }))

    return {
      usage: {
        ...aggregate.all,
        models: allModels,
      },
      deepseekUsage: aggregate.deepseek,
      otherProviderTokens: aggregate.all.totalTokens - aggregate.deepseek.totalTokens,
      unreadableSessions: unreadable,
    }
  }

  async function getUsage(force) {
    const now = Date.now()
    if (!force && usageCache && now - usageCache.at < USAGE_TTL_MS) return usageCache.value
    if (usagePending) return usagePending
    usagePending = computeUsage(now)
      .then(value => { usageCache = { at: Date.now(), value }; return value })
      .finally(() => { usagePending = null })
    return usagePending
  }

  async function handleSummary(request) {
    if (request.method !== 'GET') return new Response(null, {status: 405, headers: {Allow: 'GET'}})
    try {
      const url = new URL(request.url, 'http://localhost')
      const force = url.searchParams.get('refresh') === '1'
      const now = Date.now()
      const [balance, usageResult] = await Promise.all([getBalance(force), getUsage(force)])
      const payload = {
        ok: true,
        day: dayInfo(now).key,
        generatedAt: now,
        balance,
        usage: usageResult.usage,
        deepseekUsage: usageResult.deepseekUsage,
        otherProviderTokens: usageResult.otherProviderTokens,
        unreadableSessions: usageResult.unreadableSessions,
      }
      return new Response(JSON.stringify(payload), { status: 200, headers: JSON_HEADERS })
    } catch (error) {
      console.warn('[deepseek-usage] summary failed:', shortError(error))
      return new Response(JSON.stringify({ ok: false, error: 'internal', detail: shortError(error) }), {
        status: 500,
        headers: JSON_HEADERS,
      })
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    auth: 'required',
    resource: handleSummary,
  }))
}
