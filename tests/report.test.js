import test from 'node:test'
import assert from 'node:assert/strict'
import { summarize, start, validHandle } from '../src/data.js'
import { chapters } from '../src/story.js'

const base = { year: 2026, handle: 'sample', submissions: [], ratings: [] }
function entry(time, id, verdict = 'OK') {
  return { time, id, contest: 1, index: 'A', verdict, lang: 'C++', tags: ['math'], name: '<script>' }
}
test('UTC+8 boundaries, retries, repeated AC and year cutoff', () => {
  const t = start(2026)
  const d = summarize({
    ...base,
    submissions: [
      entry(t - 1, 0),
      entry(t + 1, 2),
      entry(t, 1, 'WRONG_ANSWER'),
      entry(t + 86400, 3),
      entry(start(2027), 4),
    ],
  })
  assert.equal(d.total, 3)
  assert.equal(d.acs, 2)
  assert.equal(d.solved.length, 1)
  assert.equal(d.persistence.attempts.length, 2)
  assert.equal(d.streak, 2)
  assert.equal(d.late, 3)
  assert.deepEqual(d.tags, [['math', 1]])
  assert.ok(!JSON.stringify(chapters(d)).includes('<script>'))
})
test('inactive, unrated and no AC', () => {
  for (const submissions of [[], [entry(start(2026), 1, 'WRONG_ANSWER')]]) {
    const pages = chapters(summarize({ ...base, submissions }))
    assert.ok(!JSON.stringify(pages).match(/NaN|undefined|Infinity/))
    assert.ok(!pages.some((p) => p.title === '赛场起伏'))
  }
})
test('rating starts before first round and stops before next year', () => {
  const d = summarize({
    ...base,
    ratings: [
      { old: 1700, rating: 1600, time: start(2026) },
      { old: 1600, rating: 1670, time: start(2026) + 86400 },
      { old: 1670, rating: 1850, time: start(2027) },
    ],
  })
  assert.deepEqual([d.initial, d.end, d.rounds.length, d.best.rating], [1700, 1670, 2, 1670])
})
test('handle validation', () => {
  assert.equal(validHandle('a_b.0-z'), true)
  assert.equal(validHandle('a;other'), false)
})
test('first AC per problem, cross-day attempts, daily record and unfinished bookmarks', () => {
  const t = start(2026)
  const d = summarize({
    ...base,
    submissions: [
      entry(t, 1, 'WRONG_ANSWER'),
      entry(t + 86470, 2),
      entry(t + 86471, 3),
      { ...entry(t + 86489, 4), index: 'B' },
      { ...entry(t + 94000, 5, 'WRONG_ANSWER'), index: 'C' },
      { ...entry(t + 95000, 6, 'TESTING'), index: 'D' },
    ].reverse(),
  })
  assert.equal(d.clean.length, 1)
  assert.equal(d.retries.length, 1)
  assert.equal(d.harvest.length, 2)
  assert.equal(d.returns[0].ac - d.returns[0].time, 86470)
  assert.deepEqual(
    d.waiting.map((q) => q.index),
    ['C'],
  )
  const pages = chapters(d)
  for (const title of ['满载而归', '一发命中', '再见，老朋友', '未完待续'])
    assert.ok(pages.some((p) => p.title === title))
  for (const page of pages)
    assert.doesNotMatch(JSON.stringify(page) + (page.details?.() || ''), /<script>|NaN|undefined/)
})
test('contest clock ignores failed submissions and takes one fastest AC per contest', () => {
  const t = start(2026)
  const d = summarize({
    ...base,
    submissions: [
      { ...entry(t, 1, 'WRONG_ANSWER'), elapsed: 6 },
      { ...entry(t + 12, 2), elapsed: 12 },
      { ...entry(t + 15, 3), elapsed: 15, index: 'B' },
      { ...entry(t + 29, 4), elapsed: 0, contest: 3 },
      { ...entry(t + 40, 5), elapsed: 2147483647, contest: 4 },
      entry(t + 44, 6),
    ],
  })
  assert.deepEqual(
    d.starts.map((q) => q.elapsed),
    [0, 12],
  )
  assert.match(chapters(d).find((p) => p.title === '开场冲刺').heading, /0 秒/)
})
