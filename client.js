window.__ModuleLoader__.load({
  id: '@local/dsh-deepseek-usage',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'deepseekUsage'
    const ENDPOINT = '/dsh-deepseek-usage/summary'
    const POLL_MS = 20000
    const CSS = ".dshdu-root { box-sizing: border-box; width: 100%; padding: 0 0 6px; }\n.dshdu-card { box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; padding: 9px 10px 7px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family); font-size: 12px; line-height: 18px; }\n.dshdu-row { display: flex; align-items: center; gap: 6px; min-width: 0; }\n.dshdu-label { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }\n.dshdu-balance { margin-left: auto; font-size: 18px; line-height: 24px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }\n.dshdu-refresh { flex: none; width: 24px; height: 24px; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-secondary); display: inline-flex; align-items: center; justify-content: center; padding: 0; cursor: pointer; }\n.dshdu-refresh:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }\n.dshdu-refresh:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }\n.dshdu-refresh[data-loading=\"true\"] svg { animation: dshdu-spin 1s linear infinite; }\n.dshdu-rule { height: 1px; background: var(--dsw-alias-border-l2); opacity: .8; }\n.dshdu-metrics { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px 12px; min-width: 0; }\n.dshdu-metric { min-width: 0; display: flex; flex-direction: column; gap: 1px; }\n.dshdu-mlabel { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; white-space: nowrap; }\n.dshdu-mvalue { font-size: 14px; line-height: 18px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.dshdu-foot { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.dshdu-warn { color: var(--dsw-alias-state-warn-label, var(--dsw-alias-label-tertiary)); }\n@keyframes dshdu-spin { to { transform: rotate(360deg); } }\n@media (prefers-reduced-motion: reduce) { .dshdu-refresh[data-loading=\"true\"] svg { animation: none; } }\n.dshdu-rail { width: 36px; height: 36px; box-sizing: border-box; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-primary); display: flex; align-items: center; justify-content: center; padding: 0; cursor: pointer; }\n.dshdu-rail:hover { background: var(--dsw-alias-interactive-bg-hover); }\n.dshdu-rail:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }\n.dshdu-rail-mark { font-size: 17px; line-height: 1; font-weight: 600; }\n.dshdu-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }\n.dshdu-footrow { display: flex; align-items: center; gap: 8px; min-width: 0; }\n.dshdu-foot { flex: 1 1 auto; min-width: 0; }\n.dshdu-detailsToggle { flex: none; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; padding: 1px 4px; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; line-height: 16px; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }\n.dshdu-detailsToggle:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }\n.dshdu-detailsToggle:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }\n.dshdu-details { display: flex; flex-direction: column; gap: 4px; padding-top: 6px; border-top: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; overflow-wrap: anywhere; }\n.dshdu-detailsLine { margin: 0; }"
    const DICTS = {"zh":{"widgetTitle":"DSH 今日用量","balanceLabel":"DeepSeek 余额","todayTokens":"今日全模型 Token","todaySpend":"今日消费","refresh":"刷新用量数据","loading":"正在读取…","updating":"正在刷新…","updatedAt":"更新于 {time}","loadFailed":"读取失败，点击刷新重试","refreshFailed":"刷新失败，可点击重试","balanceUnavailable":"余额暂不可用","balanceUnavailableWithTime":"余额暂不可用 · 更新于 {time}","emptyValue":"—","sourceApiKey":"API Key","sourceAccount":"DeepSeek 账号","detailUsage":"今日全部模型 Token：{tokens}（未缓存输入 {input}，缓存读取 {cache}，输出 {output}）","detailCost":"今日消费按 DeepSeek 官方价目估算（含其他 provider 的 DeepSeek 模型）；实际以账单为准。","detailBalanceSource":"余额来源：{source}","detailDay":"统计日期：{day}（北京时间）","detailError":"最近一次刷新失败：{detail}","ariaSummary":"DSH 今日用量：余额 {balance}，今日全模型 {tokens} Token，消费约 {cost}。点击刷新。","ariaSummaryUnavailable":"用量数据暂时读取失败，点击刷新重试。","railAria":"DeepSeek 用量。{summary}","detailNoCredentials":"未配置 DEEPSEEK_API_KEY，也未登录 DeepSeek 账号","detailDeepseekUsage":"其中 DeepSeek provider：{tokens} Token，约 {cost}。","detailUnpriced":"另有 {tokens} Token 暂无匹配价目，未计入消费估算。","refreshFailedAt":"刷新失败 · 上次 {time}","detailsButton":"详情","detailsButtonLabel":"查看用量和费用详情","ariaStale":"刷新失败，正在显示上次数据。","detailOtherUsage":"其他 provider：{tokens} Token。"},"en":{"widgetTitle":"DSH usage today","balanceLabel":"DeepSeek balance","todayTokens":"Tokens today · all","todaySpend":"Spent today","refresh":"Refresh usage data","loading":"Loading…","updating":"Updating…","updatedAt":"Updated {time}","loadFailed":"Could not load. Click refresh to retry.","refreshFailed":"Refresh failed. Click to retry.","balanceUnavailable":"Balance unavailable","balanceUnavailableWithTime":"Balance unavailable · updated {time}","emptyValue":"—","sourceApiKey":"API key","sourceAccount":"DeepSeek account","detailUsage":"All-model tokens today: {tokens} (uncached input {input}, cache read {cache}, output {output})","detailCost":"Today's spend is estimated from DeepSeek's official prices (including DeepSeek-family models from other providers); the actual bill may differ.","detailBalanceSource":"Balance source: {source}","detailDay":"Usage date: {day} (Beijing time)","detailError":"Last refresh failed: {detail}","ariaSummary":"DSH usage today: balance {balance}, all-model {tokens} tokens today, about {cost} spent. Click to refresh.","ariaSummaryUnavailable":"Usage is temporarily unavailable. Click to retry.","railAria":"DeepSeek usage. {summary}","detailNoCredentials":"No DEEPSEEK_API_KEY is configured and no DeepSeek account is signed in.","detailDeepseekUsage":"DeepSeek providers: {tokens} tokens, about {cost}.","detailUnpriced":"{tokens} tokens have no matching price and are excluded from the spend estimate.","refreshFailedAt":"Refresh failed · last {time}","detailsButton":"Details","detailsButtonLabel":"View usage definitions and pricing details","ariaStale":"Refresh failed. Showing the last successful data.","detailOtherUsage":"Other providers: {tokens} tokens."}}

    function formatCompactTokens(value) {
      const number = Number(value)
      if (!Number.isFinite(number)) return '—'
      const abs = Math.abs(number)
      if (abs >= 1e9) return (number / 1e9).toFixed(2).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1') + 'B'
      if (abs >= 1e6) return (number / 1e6).toFixed(2).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1') + 'M'
      if (abs >= 1e3) return (number / 1e3).toFixed(1).replace(/\.0$/, '') + 'K'
      return String(Math.round(number))
    }

    function formatExact(value) {
      const number = Number(value) || 0
      return String(Math.round(number)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    }

    function formatMoney(value, currency) {
      const number = Number(value)
      if (!Number.isFinite(number)) return '—'
      const symbol = currency === 'USD' ? '$' : '¥'
      return symbol + number.toFixed(2)
    }

    function formatClock(epochMs) {
      const date = new Date(epochMs)
      if (Number.isNaN(date.getTime())) return ''
      return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0')
    }

    function useSummary() {
      const [state, setState] = React.useState({ data: null, error: null, loading: true })
      const sequence = React.useRef(0)
      const startedAt = React.useRef(0)

      const load = React.useCallback((force) => {
        const now = Date.now()
        if (!force && now - startedAt.current < 1000) return
        startedAt.current = now
        const current = ++sequence.current
        setState(previous => ({ ...previous, loading: true }))
        fetch(ENDPOINT + (force ? '?refresh=1' : ''), {
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        }).then(async response => {
          let body = null
          try { body = await response.json() } catch (_error) { body = null }
          if (!response.ok || !body || body.ok !== true) {
            throw new Error((body && body.detail) || ('HTTP ' + response.status))
          }
          if (current === sequence.current) setState({ data: body, error: null, loading: false })
        }).catch(error => {
          if (current === sequence.current) {
            setState(previous => ({
              ...previous,
              loading: false,
              error: error && error.message ? String(error.message) : String(error),
            }))
          }
        })
      }, [])

      React.useEffect(() => {
        load(false)
        const timer = window.setInterval(() => {
          if (document.visibilityState === 'visible') load(false)
        }, POLL_MS)
        const onVisible = () => {
          if (document.visibilityState === 'visible') load(false)
        }
        document.addEventListener('visibilitychange', onVisible)
        window.addEventListener('focus', onVisible)
        return () => {
          sequence.current += 1
          window.clearInterval(timer)
          document.removeEventListener('visibilitychange', onVisible)
          window.removeEventListener('focus', onVisible)
        }
      }, [load])

      return { ...state, refresh: () => load(true) }
    }

    function RefreshIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M20 11a8.1 8.1 0 0 0-15.5-2M4 4v5h5' }),
      h('path', { d: 'M4 13a8.1 8.1 0 0 0 15.5 2M20 20v-5h-5' }))
    }

    function getDisplay(props) {
      const { data, error, loading, refresh } = props
      const t = props.t
      const balance = data && data.balance && data.balance.ok === true ? data.balance : null
      const balanceFailed = !!(data && data.balance && data.balance.ok === false)
      const usage = data && data.usage ? data.usage : null
      const initialLoading = !data && loading

      const balanceText = balance ? formatMoney(balance.totalBalance, balance.currency) : (initialLoading ? '…' : '—')
      const tokensText = usage ? formatCompactTokens(usage.totalTokens) : (initialLoading ? '…' : '—')
      const costText = usage
        ? (usage.costCny > 0 ? '≈ ' + formatMoney(usage.costCny, 'CNY') : formatMoney(0, 'CNY'))
        : (initialLoading ? '…' : '—')

      let foot = ''
      const time = data ? formatClock(data.generatedAt) : ''
      if (loading) foot = data ? t('updating') : t('loading')
      else if (!data) foot = t('loadFailed')
      else if (error) foot = t('refreshFailedAt', { time })
      else if (balanceFailed) foot = t('balanceUnavailableWithTime', { time })
      else foot = t('updatedAt', { time })
      const warn = Boolean(error) || balanceFailed || (!data && !loading)

      const detail = []
      if (usage) {
        detail.push(t('detailUsage', {
          tokens: formatExact(usage.totalTokens),
          input: formatExact(usage.inputTokens),
          cache: formatExact(usage.cacheReadTokens),
          output: formatExact(usage.outputTokens),
        }))
        if (data.deepseekUsage) {
          detail.push(t('detailDeepseekUsage', {
            tokens: formatExact(data.deepseekUsage.totalTokens),
            cost: formatMoney(data.deepseekUsage.costCny, 'CNY'),
          }))
          const otherTokens = Math.max(0, usage.totalTokens - data.deepseekUsage.totalTokens)
          if (otherTokens > 0) detail.push(t('detailOtherUsage', { tokens: formatExact(otherTokens) }))
        }
        if (usage.unpricedTokens > 0) detail.push(t('detailUnpriced', { tokens: formatExact(usage.unpricedTokens) }))
        detail.push(t('detailCost'))
      }
      if (balance) {
        const source = balance.source === 'api-key' ? t('sourceApiKey') : t('sourceAccount')
        detail.push(t('detailBalanceSource', { source }))
      } else if (balanceFailed) {
        detail.push(balance.error === 'no-credentials' ? t('detailNoCredentials') : (data.balance.detail || t('balanceUnavailable')))
      }
      if (data && data.day) detail.push(t('detailDay', { day: data.day }))
      if (error) detail.push(t('detailError', { detail: error }))
      const detailTitle = detail.join('\n') || t('widgetTitle')

      let aria = t('ariaSummaryUnavailable')
      if (data && usage) {
        aria = t('ariaSummary', {
          balance: balance ? balanceText : t('balanceUnavailable'),
          tokens: tokensText,
          cost: formatMoney(usage.costCny, 'CNY'),
        })
        if (error) aria += ' ' + t('ariaStale')
      } else if (loading) {
        aria = t('loading')
      }

      return { t, ...props, data, error, loading, refresh, balance, balanceFailed, usage, initialLoading,
        balanceText, tokensText, costText, foot, detailTitle, aria, warn }
    }

    function WideCard(props) {
      const v = getDisplay(props)
      const t = v.t
      const detailsId = React.useId()
      const [detailsOpen, setDetailsOpen] = React.useState(false)
      return h('div', { className: 'dshdu-root', 'data-dshdu': 'wide' },
        h('section', { className: 'dshdu-card', 'aria-label': t('widgetTitle'), title: v.detailTitle },
          h('div', { className: 'dshdu-row' },
            h('span', { className: 'dshdu-label' }, t('balanceLabel')),
            h('span', { className: 'dshdu-balance' }, v.balanceText),
            h('button', {
              type: 'button', className: 'dshdu-refresh', onClick: v.refresh,
              'aria-label': t('refresh'), title: t('refresh'),
              'aria-busy': v.loading ? 'true' : 'false',
              'data-loading': v.loading ? 'true' : 'false',
            }, h(RefreshIcon))
          ),
          h('div', { className: 'dshdu-rule', 'aria-hidden': 'true' }),
          h('div', { className: 'dshdu-metrics' },
            h('div', { className: 'dshdu-metric' },
              h('span', { className: 'dshdu-mlabel' }, t('todayTokens')),
              h('span', { className: 'dshdu-mvalue' }, v.tokensText)
            ),
            h('div', { className: 'dshdu-metric' },
              h('span', { className: 'dshdu-mlabel' }, t('todaySpend')),
              h('span', { className: 'dshdu-mvalue' }, v.costText)
            )
          ),
          h('div', { className: 'dshdu-footrow' },
            h('span', { className: 'dshdu-foot' + (v.warn ? ' dshdu-warn' : '') }, v.foot),
            h('button', {
              type: 'button', className: 'dshdu-detailsToggle',
              'aria-label': t('detailsButtonLabel'),
              'aria-expanded': detailsOpen ? 'true' : 'false',
              'aria-controls': detailsId,
              title: t('detailsButtonLabel'),
              onClick: () => setDetailsOpen(open => !open),
              onKeyDown: event => { if (event.key === 'Escape' && detailsOpen) setDetailsOpen(false) },
            }, t('detailsButton'))
          ),
          detailsOpen ? h('div', { id: detailsId, className: 'dshdu-details', role: 'note' },
            v.detailTitle.split('\n').map((line, index) => h('p', { key: index, className: 'dshdu-detailsLine' }, line))
          ) : null
        )
      )
    }

    function RailButton(props) {
      const v = getDisplay(props)
      return h('button', {
        type: 'button', className: 'dshdu-rail', onClick: v.refresh,
        'aria-label': v.aria, title: v.aria,
      }, h('span', { className: 'dshdu-rail-mark', 'aria-hidden': 'true' }, '¥'))
    }

    function Widget(props) {
      const summary = useSummary()
      const viewProps = { ...props, ...summary }
      return h(React.Fragment, null,
        h('style', null, CSS),
        viewProps.wide ? h(WideCard, viewProps) : h(RailButton, viewProps)
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTS))
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'deepseek-usage',
          order: 10,
          locale: NS,
        }, Widget))
      },
    }
  },
})
