import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from './index.js'

test('summary requires host authentication and rejects non-GET requests before reading data', async () => {
  let route
  apply({ effect: f => f(), webServer: { register: r => { route = r } } })
  assert.equal(route.auth, 'required')
  assert.equal(route.path, '/dsh-deepseek-usage/summary')
  assert.equal((await route.resource(new Request('http://localhost/', { method: 'POST' }))).status, 405)
})

test('summary never echoes private account errors or caches the response in the browser', async t => {
  let route
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('private-value') })
  apply({
    effect: f => f(), webServer: { register: r => { route = r } },
    get: key => key === 'credentials' ? { resolve: () => ({ value: 'demo' }) }
      : { getBalance: () => { throw new Error('private-value') } },
    sessionPersistence: { list: async () => [] },
  })
  const res = await route.resource(new Request('http://localhost/'))
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  const body = await res.json()
  assert.equal(body.balance.ok, false)
  assert.doesNotMatch(JSON.stringify(body), /private-value/)
})
