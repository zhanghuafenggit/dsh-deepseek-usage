/**
 * Pure daily DeepSeek-usage aggregation for the DeepSeek usage dashboard.
 *
 * The token-usage fold mirrors @deepseek-ai/dsh-token-meter's tokenUsage
 * projection: a provider-reported usage sample replaces an earlier sample for
 * the same (turn, step), while llm/retry-started closes the replacement slot.
 * Samples are attributed to the local calendar day of their settlement event.
 */

export const DEEPSEEK_PROVIDERS = new Set(['deepseek-official', 'deepseek-account'])
export const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000

const PEAK_HOURS = [[9, 12], [14, 18]]

/** 2026 Chinese public holidays: the official schedule lists them as all-day off-peak days. */
const HOLIDAYS = new Set([
  '2026-01-01', '2026-01-02', '2026-01-03',
  '2026-02-15', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19',
  '2026-02-20', '2026-02-21', '2026-02-22', '2026-02-23',
  '2026-04-04', '2026-04-05', '2026-04-06',
  '2026-05-01', '2026-05-02', '2026-05-03', '2026-05-04', '2026-05-05',
  '2026-06-19', '2026-06-20', '2026-06-21',
  '2026-09-25', '2026-09-26', '2026-09-27',
  '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05',
  '2026-10-06', '2026-10-07',
])

/** CNY per 1M tokens: [off-peak, peak]. Source: api-docs.deepseek.com pricing, checked 2026-12-18. */
const PRICES = {
  flash: { hit: [0.02, 0.04], miss: [1, 2], out: [4, 8] },
  pro: { hit: [0.15, 0.3], miss: [4.5, 9], out: [13.5, 27] },
}

function pad2(value) { return String(value).padStart(2, '0') }

/** Beijing-time calendar-day range containing the supplied epoch milliseconds. */
export function dayInfo(nowMs) {
  const shifted = new Date(nowMs + BEIJING_OFFSET_MS)
  const year = shifted.getUTCFullYear()
  const month = shifted.getUTCMonth()
  const day = shifted.getUTCDate()
  return {
    key: year + '-' + pad2(month + 1) + '-' + pad2(day),
    start: Date.UTC(year, month, day) - BEIJING_OFFSET_MS,
    end: Date.UTC(year, month, day + 1) - BEIJING_OFFSET_MS,
  }
}

/** Official DeepSeek price window: Beijing weekday 09:00-12:00 and 14:00-18:00, except public holidays. */
export function isPeakTime(epochMs) {
  const shifted = new Date(epochMs + BEIJING_OFFSET_MS)
  const dow = shifted.getUTCDay()
  if (dow === 0 || dow === 6) return false
  if (HOLIDAYS.has(shifted.toISOString().slice(0, 10))) return false
  const hour = shifted.getUTCHours()
  return PEAK_HOURS.some(([start, end]) => hour >= start && hour < end)
}

/** Resolve the official DeepSeek price tier for one provider/model pair. */
export function priceTier(_provider, model) {
  // Price by model family, regardless of the calling provider: a third-party-routed
  // DeepSeek Flash model still uses the official DeepSeek Flash schedule in
  // our estimate. Unknown families stay unpriced instead of guessing.
  const name = String(model || '').toLowerCase()
  if (!name.includes('deepseek')) return null
  if (name === 'deepseek-v4-pro' || name.includes('v4-pro') || name.includes('v4pro') || name.includes('reasoner')) return 'pro'
  if (name.includes('flash')) return 'flash'
  return null
}

function numberOr0(value) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : 0
}

export function bucketsFrom(usage) {
  const inputTokens = numberOr0(usage && usage.inputTokens)
  const outputTokens = numberOr0(usage && usage.outputTokens)
  const cacheReadTokens = numberOr0(usage && usage.cacheReadTokens)
  const cacheWriteTokens = numberOr0(usage && usage.cacheWriteTokens)
  return { inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens }
}

export function emptyUsage() {
  return {
    totalTokens: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0,
    costCny: 0, unpricedTokens: 0, calls: 0,
  }
}

function addBuckets(target, delta) {
  target.inputTokens += delta.inputTokens
  target.outputTokens += delta.outputTokens
  target.cacheReadTokens += delta.cacheReadTokens
  target.cacheWriteTokens += delta.cacheWriteTokens
  target.totalTokens += delta.inputTokens + delta.outputTokens + delta.cacheReadTokens + delta.cacheWriteTokens
}

function sameBuckets(left, right) {
  return left.inputTokens === right.inputTokens
    && left.outputTokens === right.outputTokens
    && left.cacheReadTokens === right.cacheReadTokens
    && left.cacheWriteTokens === right.cacheWriteTokens
}

function subtractBuckets(left, right) {
  return {
    inputTokens: left.inputTokens - right.inputTokens,
    outputTokens: left.outputTokens - right.outputTokens,
    cacheReadTokens: left.cacheReadTokens - right.cacheReadTokens,
    cacheWriteTokens: left.cacheWriteTokens - right.cacheWriteTokens,
  }
}

function tierCost(tier, buckets, peak) {
  const price = PRICES[tier]
  const slot = peak ? 1 : 0
  return (
    buckets.cacheReadTokens * price.hit[slot]
    + (buckets.inputTokens + buckets.cacheWriteTokens) * price.miss[slot]
    + buckets.outputTokens * price.out[slot]
  ) / 1_000_000
}

/**
 * Sum one Session's DeepSeek usage inside a calendar-day range.
 * @param events Session events ordered by seq.
 * @param options Calendar range plus the fork-inherited prefix to exclude.
 * @returns all/DeepSeek aggregates and per-model rows; only DeepSeek rows contribute cost.
 */
export function summarizeSessionDay(events, options) {
  const { start, end, inheritedCount = 0 } = options
  const all = emptyUsage()
  const deepseek = emptyUsage()
  const models = new Map()
  const stepStarts = new Map()
  let currentMeta = { provider: 'unknown', model: 'unknown' }
  let last = null

  const record = (provider, model, buckets, priceTime) => {
    const total = buckets.inputTokens + buckets.outputTokens + buckets.cacheReadTokens + buckets.cacheWriteTokens
    const tier = priceTier(provider, model)
    const costCny = tier ? tierCost(tier, buckets, isPeakTime(priceTime)) : 0
    const unpriced = tier ? 0 : total
    addBuckets(all, buckets)
    all.costCny += costCny
    all.unpricedTokens += unpriced
    all.calls += 1
    const isDeepSeek = DEEPSEEK_PROVIDERS.has(String(provider || ''))
    if (isDeepSeek) {
      addBuckets(deepseek, buckets)
      deepseek.costCny += costCny
      deepseek.unpricedTokens += unpriced
      deepseek.calls += 1
    }
    const key = String(provider) + '\u0000' + String(model)
    let row = models.get(key)
    if (!row) {
      row = { provider: String(provider), model: String(model), ...emptyUsage() }
      models.set(key, row)
    }
    addBuckets(row, buckets)
    row.costCny += costCny
    row.unpricedTokens += unpriced
    row.calls += 1
  }

  for (let index = inheritedCount; index < events.length; index += 1) {
    const event = events[index]
    if (!event || typeof event !== 'object') continue
    const data = event.data
    const time = Number(event.time) || 0
    if (event.type === 'step/start' && data) {
      stepStarts.set(data.turn + ':' + data.step, time)
      continue
    }
    if (event.type === 'request/header') {
      const config = data && data.header && data.header.config
      if (config && typeof config.provider === 'string') {
        currentMeta = { provider: config.provider, model: typeof config.model === 'string' ? config.model : 'unknown' }
      }
      continue
    }
    if (event.type === 'llm/retry-started') {
      if (last && data && last.turn === data.turn && last.step === data.step) last = null
      continue
    }
    if (event.type === 'assistant/message' || event.type === 'assistant/attempt') {
      if (!data) continue
      let usage = event.type === 'assistant/message' ? data.usage : undefined
      if (!usage && event.type === 'assistant/attempt' && Array.isArray(data.stream)) {
        for (let j = data.stream.length - 1; j >= 0; j -= 1) {
          const part = data.stream[j]
          if (part && part.type === 'chunk' && part.chunk && part.chunk.type === 'usage') {
            usage = part.chunk.usage
            break
          }
        }
      }
      if (!usage) continue
      const key = data.turn + ':' + data.step
      const buckets = bucketsFrom(usage)
      const previous = last && last.turn === data.turn && last.step === data.step ? last.buckets : null
      if (previous && sameBuckets(previous, buckets)) {
        last = { turn: data.turn, step: data.step, buckets }
        continue
      }
      const delta = previous ? subtractBuckets(buckets, previous) : buckets
      last = { turn: data.turn, step: data.step, buckets }
      if (time < start || time >= end) continue
      const source = data.message && data.message.source
      const provider = (source && source.provider) || currentMeta.provider
      const model = (source && source.model) || currentMeta.model
      record(provider, model, delta, stepStarts.get(key) ?? time)
      continue
    }
    if (event.type === 'compaction/summary' && data && data.usage) {
      if (time < start || time >= end) continue
      record(data.provider || currentMeta.provider, data.model || currentMeta.model, bucketsFrom(data.usage), time)
    }
  }

  return {
    all,
    deepseek,
    models: [...models.values()].sort((left, right) => right.totalTokens - left.totalTokens),
  }
}

/** Merge one session summary into a cross-session aggregate (models keyed by provider + NUL + model). */
export function mergeSessionSummary(target, summary) {
  for (const name of ['all', 'deepseek']) {
    const destination = target[name]
    const source = summary[name]
    for (const field of ['totalTokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'costCny', 'unpricedTokens', 'calls']) {
      destination[field] += source[field] || 0
    }
  }
  for (const row of summary.models) {
    const key = row.provider + '\u0000' + row.model
    let destination = target.models.get(key)
    if (!destination) {
      destination = { provider: row.provider, model: row.model, ...emptyUsage() }
      target.models.set(key, destination)
    }
    for (const field of ['totalTokens', 'inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'costCny', 'unpricedTokens', 'calls']) {
      destination[field] += row[field] || 0
    }
  }
  return target
}

/** New cross-session aggregate. */
export function emptyAggregate() {
  return { all: emptyUsage(), deepseek: emptyUsage(), models: new Map() }
}
