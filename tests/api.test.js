import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from '../src/api.js'
import { start } from '../src/data.js'

test('page through later years, deduplicate, stop at boundary and use cache', async (t) => {
  const data = new Map()
  globalThis.localStorage = { getItem: (key) => data.get(key), setItem: (k, v) => data.set(k, v) }
  t.after(() => {
    delete globalThis.localStorage
  })
  const record = (id, time) => ({
    id,
    creationTimeSeconds: time,
    author: { participantType: id === 1000 ? 'CONTESTANT' : 'PRACTICE' },
    relativeTimeSeconds: 60,
    problem: { index: 'A', contestId: 42, name: 'One' },
  })
  const mock = t.mock.method(globalThis, 'fetch', async (url) => {
    const u = new URL(url)
    let result
    if (u.pathname.endsWith('info')) result = [{ handle: 'Owl' }]
    else if (u.pathname.endsWith('rating')) result = []
    else if (u.searchParams.get('from') === '1') {
      result = Array.from({ length: 1000 }, (_, i) => record(2000 - i, start(2027) - i))
    } else {
      assert.equal(u.searchParams.get('from'), '1001')
      result = [record(1001, start(2027) - 999), record(1000, start(2026)), record(999, start(2026) - 1)]
    }
    return { status: 200, json: async () => ({ status: 'OK', result }) }
  })
  const args = ['owl', 2026, new AbortController().signal, () => {}]
  const d = await load(...args)
  assert.equal(d.submissions.length, 1000)
  assert.equal(d.submissions[0].elapsed, undefined)
  assert.equal(d.submissions.at(-1).elapsed, 60)
  assert.equal((await load(...args)).submissions.length, 1000)
  assert.equal(mock.mock.callCount(), 4)
})
