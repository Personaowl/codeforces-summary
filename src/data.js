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

export function summarize({ handle, year, submissions, ratings, saved }) {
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
  const openers = new Map()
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
    p.lastTry = s.time
    if (
      s.verdict === 'OK' &&
      Number.isInteger(s.contest) &&
      Number.isInteger(s.elapsed) &&
      s.elapsed >= 0 &&
      s.elapsed < 2147483647
    ) {
      const previous = openers.get(s.contest)
      if (!previous || s.elapsed < previous.elapsed) openers.set(s.contest, s)
    }
    if (!p.ac) {
      p.attempts.push(s.verdict)
      if (s.verdict === 'OK') p.ac = s.time
    }
  }
  const solved = [...problems.values()].filter((p) => p.ac).sort((a, b) => a.ac - b.ac)
  const clean = solved.filter((p) => p.attempts.length === 1)
  const retries = solved.filter((p) => p.attempts.length > 1)
  const waiting = [...problems.values()]
    .filter((p) => !p.ac && p.attempts.some((v) => !['TESTING', 'SKIPPED'].includes(v)))
    .sort((a, b) => b.attempts.length - a.attempts.length || b.lastTry - a.lastTry)
  const returns = retries
    .filter((p) => day(p.time) !== day(p.ac))
    .sort((a, b) => b.ac - b.time - (a.ac - a.time))
  const busiest = tally(solved.map((p) => day(p.ac)))[0]?.[0]
  const harvest = solved.filter((p) => day(p.ac) === busiest)
  const starts = [...openers.values()].sort((a, b) => a.elapsed - b.elapsed)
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
    clean,
    retries,
    waiting,
    returns,
    harvest,
    starts,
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
