import test from 'node:test'
import assert from 'node:assert/strict'
import {
  dayInfo, emptyAggregate, isPeakTime, mergeSessionSummary, summarizeSessionDay,
} from './usage-core.js'

const at = time => Date.parse('2026-11-06T' + time + '+08:00')
const day = dayInfo(at('10:00'))
const flash = { provider: 'deepseek-official', model: 'deepseek-flash' }

function message(time, step, usage, source = flash) {
  return { type: 'assistant/message', time, data: { turn: 1, step, usage, message: { source } } }
}

test('Beijing day includes midnight, excludes next midnight and fork history', () => {
  assert.deepEqual(day, {
    key: '2026-11-06',
    start: Date.parse('2026-11-05T16:00Z'),
    end: Date.parse('2026-11-06T16:00Z'),
  })
  const events = [day.start - 1, day.start, day.end - 1, day.end].map(
    (time, step) => message(time, step, { inputTokens: 2 ** step }),
  )
  assert.equal(summarizeSessionDay(events, day).all.totalTokens, 6)
  assert.equal(summarizeSessionDay(events, { ...day, inheritedCount: 2 }).all.totalTokens, 4)
})

test('peak windows exclude lunch, weekends and built-in holidays', () => {
  for (const time of ['09:00', '11:59', '14:00', '17:59']) assert.ok(isPeakTime(at(time)), time)
  for (const time of ['08:59', '12:00', '13:59', '18:00']) assert.ok(!isPeakTime(at(time)), time)
  assert.equal(isPeakTime(Date.parse('2026-11-07T10:00+08:00')), false)
  assert.equal(isPeakTime(Date.parse('2026-10-01T10:00+08:00')), false)
})

test('last attempt sample is corrected by the final message, retry starts a new sample', () => {
  const time = at('10:00')
  const stream = [2, 10].map(inputTokens => ({
    type: 'chunk', chunk: { type: 'usage', usage: { inputTokens } },
  }))
  const initial = [
    { type: 'request/header', time, data: { header: { config: flash } } },
    { type: 'assistant/attempt', time, data: { turn: 1, step: 1, stream } },
  ]
  assert.equal(summarizeSessionDay(initial, day).all.totalTokens, 10)
  const final = message(time, 1, { inputTokens: 8, outputTokens: 3 })
  const result = summarizeSessionDay([
    ...initial, final, final,
    { type: 'llm/retry-started', time, data: { turn: 1, step: 1 } },
    final,
  ], day)
  assert.equal(result.all.inputTokens, 16)
  assert.equal(result.all.outputTokens, 6)
  assert.equal(result.all.totalTokens, 22)
  assert.equal(result.models.length, 1)
})

const sample = inputTokens => ({ type: 'chunk', chunk: { type: 'usage', usage: { inputTokens } } })
const finish = { type: 'chunk', chunk: { type: 'finish', reason: { kind: 'max-tokens', maxTokens: 100 } } }

function attempt(time, ...stream) {
  return { type: 'assistant/attempt', time, data: { turn: 1, step: 1, stream } }
}

test('a finished attempt and a same-step resend both count without retry-started', () => {
  const time = at('10:00')
  const header = { type: 'request/header', time, data: { header: { config: flash } } }
  const resend = message(time, 1, { inputTokens: 8000 })
  for (const stream of [[sample(500), sample(10000), finish], [finish, sample(10000)]]) {
    const result = summarizeSessionDay([header, attempt(time, ...stream), resend, resend], day)
    for (const row of [result.all, result.deepseek, result.models[0]]) {
      assert.equal(row.totalTokens, 18000)
      assert.equal(row.calls, 2)
      assert.ok(Math.abs(row.costCny - 0.036) < 1e-12)
    }
  }
})

test('finish closes a corrected or unchanged sample only when usage is present', () => {
  const time = at('10:00')
  const total = (...stream) => summarizeSessionDay([
    attempt(time, sample(10)), attempt(time, ...stream), message(time, 1, { inputTokens: 8 }),
  ], day).all.totalTokens
  assert.equal(total(sample(10), finish), 18)
  assert.equal(total(sample(12), finish), 20)
  assert.equal(total(finish), 8)
  assert.equal(total(sample(12)), 8)
})

test('third-party Flash uses step start for pricing and counts cache writes as misses', () => {
  const result = summarizeSessionDay([
    { type: 'step/start', time: at('08:59'), data: { turn: 1, step: 1 } },
    message(at('09:01'), 1, {
      inputTokens: 500000, cacheWriteTokens: 500000, cacheReadTokens: 1000000, outputTokens: 1000000,
    }, { ...flash, provider: 'custom' }),
  ], day)
  assert.equal(result.all.totalTokens, 3000000)
  assert.equal(result.all.costCny, 5.02)
  assert.equal(result.all.unpricedTokens, 0)
  assert.equal(result.deepseek.totalTokens, 0)
})

test('merge combines identical model rows, separates providers and keeps unpriced tokens', () => {
  const aggregate = emptyAggregate()
  const time = at('10:00')
  const summary = { type: 'compaction/summary', time, data: {
    provider: 'deepseek-account', model: 'deepseek-v4-pro', usage: { outputTokens: 1000000 },
  } }
  for (const provider of ['custom', 'deepseek-official']) {
    mergeSessionSummary(aggregate, summarizeSessionDay([
      summary, message(time, 1, { inputTokens: 25 }, { provider, model: 'unknown' }),
    ], day))
  }
  assert.equal(aggregate.models.size, 3)
  assert.equal(aggregate.models.get('deepseek-account\0deepseek-v4-pro').totalTokens, 2000000)
  assert.equal(aggregate.all.totalTokens, 2000050)
  assert.equal(aggregate.all.unpricedTokens, 50)
  assert.equal(aggregate.all.costCny, 54)
  assert.equal(aggregate.deepseek.totalTokens, 2000025)
})
