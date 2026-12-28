import test from 'node:test'
import assert from 'node:assert/strict'
import { summarize, start, example, validHandle } from '../src/data.js'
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
test('example covers full journey', () => {
  assert.equal(chapters(summarize(example(2026))).length, 9)
  assert.equal(validHandle('a_b.0-z'), true)
  assert.equal(validHandle('a;other'), false)
})
