import { start, currentYear } from './data.js'

let nextCall = 0
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function request(method, params, signal) {
  for (let n = 0; n < 3; n++) {
    await wait(Math.max(0, nextCall - Date.now()))
    signal.throwIfAborted()
    nextCall = Date.now() + 2150
    let json
    try {
      const url = 'https://codeforces.com/api/' + method + '?' + new URLSearchParams(params)
      const res = await fetch(url, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(25000)]),
        credentials: 'omit',
      })
      if (res.status === 429 || res.status >= 500) throw Error()
      json = await res.json()
    } catch {
      signal.throwIfAborted()
      if (n === 2) throw Error('暂时连不上 Codeforces，请检查网络，或稍后重试。')
      await wait(2000 * (n + 1))
      continue
    }
    if (json.status === 'OK' && Array.isArray(json.result)) return json.result
    if (/not found|should contain|invalid handle/i.test(json.comment))
      throw Error('没有找到这个账号，请检查 Handle 的拼写。')
    if (!/limit exceeded/i.test(json.comment)) throw Error('Codeforces 未能返回记录，请稍后再试。')
    await wait(2500 * (n + 1))
  }
  throw Error('请求有些频繁，请稍等片刻再试。')
}
const prefix = 'owl-report-v2:'
export function clearCache() {
  for (const key of Object.keys(localStorage))
    if (/^owl-report-v\d+:/.test(key)) localStorage.removeItem(key)
}
export async function load(handle, year, signal, notify, refresh = false) {
  const key = prefix + handle.toLowerCase() + ':' + year
  if (!refresh)
    try {
      const cached = JSON.parse(localStorage.getItem(key))
      if (cached && Date.now() - cached.saved < (year === currentYear() ? 900000 : 86400000))
        return cached
    } catch {
      /* Caching is optional. */
    }
  notify('正在查找你的车票…')
  const [profile] = await request('user.info', { handles: handle }, signal)
  if (!profile) throw Error('没有找到这个账号，请检查 Handle。')
  handle = profile.handle
  notify('正在整理每一场比赛…')
  const history = await request('user.rating', { handle }, signal)
  const ratings = history.map((r) => ({
    name: r.contestName,
    old: r.oldRating,
    rating: r.newRating,
    rank: r.rank,
    time: r.ratingUpdateTimeSeconds,
    contest: r.contestId,
  }))
  const submissions = [],
    seen = new Set(),
    count = 1000
  for (let from = 1; ; from += count) {
    notify(from === 1 ? '正在翻阅提交记录…' : `已翻过 ${from - 1} 条提交，继续寻找 ${year} 年的足迹…`)
    const list = await request('user.status', { handle, from, count }, signal)
    for (const s of list) {
      const time = s.creationTimeSeconds,
        p = s.problem
      if (time < start(year) || time >= start(year + 1) || seen.has(s.id)) continue
      seen.add(s.id)
      submissions.push({
        id: s.id,
        time,
        contest: p.contestId ?? s.contestId,
        set: p.problemsetName,
        index: p.index,
        name: p.name,
        tags: p.tags || [],
        level: p.rating,
        lang: s.programmingLanguage,
        // Only official contestant submissions have an eligible race clock.
        elapsed: s.author?.participantType === 'CONTESTANT' ? s.relativeTimeSeconds : undefined,
        verdict: s.verdict || 'TESTING',
      })
    }
    if (list.length < count || list.at(-1).creationTimeSeconds < start(year)) break
  }
  signal.throwIfAborted()
  const result = { handle, year, ratings, submissions, saved: Date.now() }
  try {
    localStorage.setItem(key, JSON.stringify(result))
  } catch {
    /* Quota / private mode */
  }
  return result
}
