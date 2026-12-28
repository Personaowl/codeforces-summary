// The report uses one timezone so shared links tell the same story everywhere.
const offset = 8 * 3600
export const stamp = (time) => new Date((time + offset) * 1000).toISOString()
export const currentYear = () => +stamp(Date.now() / 1000).slice(0, 4)
export const start = (year) => Date.UTC(year, 0, 1) / 1000 - offset
export const day = (t) => stamp(t).slice(0, 10)
export const clock = (t) => stamp(t).slice(11, 16)
export const date = (t) => `${+stamp(t).slice(5, 7)} 月 ${+stamp(t).slice(8, 10)} 日`
export const validHandle = (h) => /^[a-zA-Z0-9_.-]{1,24}$/.test(h)

function tally(list) {
  const counts = new Map()
  for (const key of list) counts.set(key, (counts.get(key) || 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}
const top = (list, score) =>
  list.reduce((best, item) => (!best || score(item) > score(best) ? item : best), null)

export function summarize({ handle, year, submissions, ratings, demo, saved }) {
  const inYear = (t) => t >= start(year) && t < start(year + 1)
  const entries = submissions
    .filter((s) => inYear(s.time))
    .sort((a, b) => a.time - b.time || a.id - b.id)
  const days = tally(entries.map((s) => day(s.time)))
  const hours = Array(24).fill(0)
  const months = Array(12).fill(0)
  let streak = 0,
    run = 0,
    last,
    streakEnd
  const problems = new Map()
  for (const s of entries) {
    const iso = stamp(s.time)
    hours[+iso.slice(11, 13)]++
    months[+iso.slice(5, 7) - 1]++
    const today = Date.parse(day(s.time))
    if (last !== today) {
      run = last + 86400000 === today ? run + 1 : 1
      if (run > streak) {
        streak = run
        streakEnd = s.time
      }
      last = today
    }
    const key = JSON.stringify([s.set, s.contest, s.index, s.contest ? null : s.name])
    if (!problems.has(key)) problems.set(key, { ...s, attempts: [], ac: null })
    const p = problems.get(key)
    if (!p.ac) {
      p.attempts.push(s.verdict)
      if (s.verdict === 'OK') p.ac = s.time
    }
  }
  const solved = [...problems.values()].filter((p) => p.ac).sort((a, b) => a.ac - b.ac)
  const tags = tally(solved.flatMap((p) => p.tags.filter((t) => !t.startsWith('*'))))
  const verdicts = tally(entries.map((s) => s.verdict))
  const languages = tally(entries.map((s) => s.lang))
  const history = ratings.filter((r) => r.time < start(year + 1)).sort((a, b) => a.time - b.time)
  const rounds = history.filter((r) => inYear(r.time))
  const initial = rounds[0]?.old ?? history.at(-1)?.rating
  const end = history.at(-1)?.rating
  const peak = top(rounds, (r) => r.rating)
  const highest = top(
    solved.filter((p) => p.level),
    (p) => p.level,
  )
  const persistence = top(solved, (p) => p.attempts.length)
  const best = top(rounds, (r) => r.rating - r.old)
  const late = entries.filter((s) => +clock(s.time).slice(0, 2) < 5)
  return {
    handle,
    year,
    demo,
    saved,
    total: entries.length,
    first: entries[0],
    last: entries.at(-1),
    days,
    hours,
    months,
    streak,
    streakEnd,
    solved,
    tags,
    verdicts,
    languages,
    rounds,
    initial,
    end,
    peak,
    highest,
    persistence,
    best,
    late: late.length,
    night: late.at(-1),
    tried: problems.size,
    acs: verdicts.find(([v]) => v === 'OK')?.[1] || 0,
  }
}

// Deterministic, local example. Never substituted for missing API results.
export function example(year) {
  const submissions = [],
    ratings = []
  const names = [
    'Seaside Express',
    'Paper Planes',
    'Summer Rain',
    'Mountain Lights',
    'Starry Night',
    'Sunflowers',
  ]
  const tags = ['dp', 'math', 'greedy', 'graphs', 'binary search', 'strings', 'implementation', 'trees']
  let seed = 52
  function rand(n) {
    seed = (seed * 16807) % 2147483647
    return seed % n
  }
  for (let i = 0; i < 328; i++) {
    const t = start(year) + (rand(360) * 24 + rand(18) + 6) * 3600 + rand(3000)
    const p = {
      time: t,
      name: names[i % 6] + ' ' + (1 + Math.floor(i / 6)),
      contest: 1000 + i,
      index: 'ABCDEF'[i % 6],
      level: 800 + rand(15) * 100,
      tags: [tags[rand(8)], tags[rand(4) + 4]],
      lang: rand(6) ? 'C++20' : 'Python 3',
    }
    p.tags = [...new Set(p.tags)]
    const attempts = i === 12 ? 11 : rand(4)
    if (i === 12) {
      p.name = 'Midnight Train'
      p.time = start(year) + (154 * 24 + 23) * 3600 + 2400
    }
    for (let j = 0; j <= attempts; j++)
      submissions.push({
        ...p,
        id: submissions.length + 1,
        time: p.time + j * 300,
        verdict: j === attempts && i % 7 ? 'OK' : rand(4) ? 'WRONG_ANSWER' : 'TIME_LIMIT_EXCEEDED',
      })
  }
  let old = 1348
  const series = [
    1410, 1392, 1477, 1503, 1455, 1546, 1623, 1602, 1588, 1694, 1746, 1731, 1755, 1804, 1786, 1863, 1927,
    1905,
  ]
  series.forEach((rating, i) => {
    ratings.push({
      old,
      rating,
      time: start(year) + (i * 20 + 9) * 86400,
      rank: 220 + rand(1600),
      name: 'Example Round #' + (i + 1),
    })
    old = rating
  })
  return { year, handle: 'OwlExpress', demo: true, submissions, ratings }
}
