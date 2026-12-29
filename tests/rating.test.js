import test from 'node:test'
import assert from 'node:assert/strict'
import { rankAt, ratingStops, score } from '../src/rating.js'

test('inclusive rank boundaries and two-tone names', () => {
  const bounds = [1200, 1400, 1600, 1900, 2100, 2300, 2400, 2600, 3000, 4000]
  const names = [
    'Newbie',
    'Pupil',
    'Specialist',
    'Expert',
    'Candidate Master',
    'Master',
    'International Master',
    'Grandmaster',
    'International Grandmaster',
    'Legendary Grandmaster',
    'Tourist',
  ]
  bounds.forEach((v, i) => {
    assert.equal(rankAt(v - 1).name, names[i])
    assert.equal(rankAt(v).name, names[i + 1])
  })
  assert.match(score(0, true), /Unrated/)
  assert.match(score(3200), /color:#000000">3<\/span>200/)
})
test('the same score maps to the same hue going up and down, including exact bounds', () => {
  assert.deepEqual(ratingStops(1300, 1700), [
    [0, '#008000'],
    [0.25, '#008000'],
    [0.25, '#03a89e'],
    [0.75, '#03a89e'],
    [0.75, '#0000ff'],
    [1, '#0000ff'],
  ])
  assert.deepEqual(ratingStops(1600, 1600), [
    [0, '#0000ff'],
    [1, '#0000ff'],
  ])
  assert.equal(ratingStops(2099, 2100).at(-1)[1], '#ff8c00')
  assert.equal(ratingStops(2300, 2399).length, 2)
})
