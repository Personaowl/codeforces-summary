import { date, clock } from './data.js'
import { ranks, rankAt, ratingStops, score } from './rating.js'

export const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const diff = (n) => (n > 0 ? '+' + n : String(n))
const num = (n) => n.toLocaleString('en-US')
const short = {
  WRONG_ANSWER: 'WA',
  TIME_LIMIT_EXCEEDED: 'TLE',
  MEMORY_LIMIT_EXCEEDED: 'MLE',
  RUNTIME_ERROR: 'RE',
  COMPILATION_ERROR: 'CE',
  OK: 'AC',
  SKIPPED: '跳过',
  TESTING: '评测中',
}
const label = (v) => short[v] || esc(v)
const pad = (n) => String(n).padStart(2, '0')
const duration = (s) =>
  s >= 86400
    ? Math.floor(s / 86400) +
      ' 天' +
      (s % 86400 >= 3600 ? ' ' + Math.floor((s % 86400) / 3600) + ' 小时' : '')
    : [
        s >= 3600 ? Math.floor(s / 3600) + ' 小时' : '',
        s % 3600 >= 60 ? Math.floor((s % 3600) / 60) + ' 分' : '',
        s % 60 || !s ? (s % 60) + ' 秒' : '',
      ]
        .filter(Boolean)
        .join(' ')
const dial = (ratio, text, caption) => `<div class="dial">
  <svg viewBox="0 0 220 220" aria-hidden="true">
    <circle cx="110" cy="110" r="95" stroke="#e4e9dd"/>
    <circle cx="110" cy="110" r="95" stroke="currentColor" pathLength="100" stroke-dasharray="${100 * ratio} 100" />
  </svg><div><b>${text}</b><span>${caption}</span></div></div>`
function ticket(title, items, footer) {
  return `<div class="ticket"><div>${title}</div>${items.map(([left, right], i) => `<p style="--order:${i}"><b>${left}</b><span>${right}</span></p>`).join('')}<small>${footer}</small></div>`
}
const rate = (a, b) => ((100 * a) / b).toFixed(1) + '%'
const stats = (items) =>
  '<dl>' + items.map(([v, t]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('') + '</dl>'
const rows = (pairs) =>
  pairs.map(([a, b]) => `<div class="row"><span>${a}</span><b>${b}</b></div>`).join('')
const button = (action, title) =>
  `<button class="link" data-action="${action}">${title} <svg><use href="#next"/></svg></button>`
const link = (url, text) =>
  `<a href="https://codeforces.com/${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`
const picture = (id, caption) =>
  `<figure><div class="photo scene${id}" role="img" aria-label="${['猫头鹰乘上列车', '猫头鹰举起奖杯', '猫头鹰在夜里写代码', '猫头鹰送来信封'][id]}"></div><figcaption>${caption}</figcaption></figure>`

function bars(counts, unit) {
  const max = Math.max(...counts, 1)
  return `<div class="histogram ${counts.length === 24 ? 'hours' : ''}" aria-label="分${unit}提交量">${counts
    .map((n, i) => {
      const x = unit === '月' ? i + 1 : i
      return `<div title="${x}${unit} · ${n} 次" style="--value:${(100 * n) / max}%;--i:${i}" class="${n === max ? 'max' : ''}"><i></i><small>${x}</small></div>`
    })
    .join('')}</div>`
}
function curve(d) {
  const values = [d.initial, ...d.rounds.map((r) => r.rating)]
  const min = Math.min(...values),
    max = Math.max(...values),
    range = max - min || 1
  const points = values.map((v, i) => [
    10 + (i * 440) / (values.length - 1),
    max === min ? 82 : 145 - (127 * (v - min)) / range,
  ])
  const line = points.map((p) => p.join(',')).join(' ')
  const gradient = ratingStops(min, max)
    .map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`)
    .join('')
  return `<div class="curve"><div>${score(d.initial, d.initial === 0)} <span class="rating-arrow">→</span> ${score(d.end)}</div>
    <svg viewBox="0 0 460 170" role="img" aria-label="评分从 ${d.initial} 变为 ${d.end}">
    <defs><linearGradient id="ratingLine" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="145" y2="18">${gradient}</linearGradient></defs>
    <path fill="url(#ratingLine)" opacity=".09" stroke="none" d="M10 165 L${line} L450 165 Z"/>
    <polyline points="${line}" pathLength="1" stroke-width="4" stroke="url(#ratingLine)"/>
    ${points.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${points.length > 50 ? 2 : 5}" stroke="${rankAt(values[i]).color}" fill="white"><title>${values[i]} · ${i === 0 && !d.initial ? 'Unrated' : rankAt(values[i]).name}</title></circle>`).join('')}</svg>
    <input aria-label="沿着评分曲线回看比赛" type="range" min="0" max="${values.length - 1}" value="${values.length - 1}">
    <output></output></div>`
}
function ranking(list) {
  return `<div class="ranking">${list
    .slice(0, 5)
    .map(
      ([t, n]) => `<div>${esc(t)}<b>${n} 题</b><i style="--value:${(100 * n) / list[0][1]}%"></i></div>`,
    )
    .join('')}</div>`
}
function calendar(d) {
  const counts = new Map(d.days)
  const months = d.months.map((n, i) => {
    const length = new Date(Date.UTC(d.year, i + 1, 0)).getUTCDate()
    const offset = (new Date(Date.UTC(d.year, i, 1)).getUTCDay() + 6) % 7
    const dates = Array.from({ length }, (_, j) => {
      const key = d.year + '-' + pad(i + 1) + '-' + pad(j + 1)
      const count = counts.get(key) || 0
      const intensity = count >= 10 ? 4 : count >= 5 ? 3 : count >= 2 ? 2 : count
      return (
        '<div class="heat h' +
        intensity +
        '" ' +
        (j ? '' : 'style="grid-column:' + (offset + 1) + '"') +
        '>' +
        (j + 1) +
        '<small>' +
        count +
        ' 次</small></div>'
      )
    })
    return (
      '<details ' +
      (i === d.months.indexOf(Math.max(...d.months)) ? 'open' : '') +
      '><summary>' +
      (i + 1) +
      ' 月 · ' +
      n +
      ' 次提交</summary><div class="calendar">' +
      [...'一二三四五六日'].map((x) => '<b>' + x + '</b>').join('') +
      dates.join('') +
      '</div></details>'
    )
  })
  return (
    '<p>最长连续提交 ' +
    d.streak +
    ' 天。展开月份查看每天的提交次数，颜色越深，提交越多。</p>' +
    months.join('')
  )
}

function milestone(rounds) {
  for (const { min: cutoff, name: rank, color } of [...ranks].reverse()) {
    const hit = rounds.find((r) => r.old < cutoff && r.rating >= cutoff)
    if (hit)
      return (
        '<p>' +
        date(hit.time) +
        '，你的 Rating 从 ' +
        score(hit.old, hit.old === 0) +
        ' 升至 ' +
        score(hit.rating) +
        `，跨过了 <strong class="score" style="--rank:${color}">` +
        rank +
        '</strong> 的分数线。</p>'
      )
  }
  return ''
}
export function chapters(d) {
  const pages = []
  function add(title, heading, body, art, action, details) {
    pages.push({ title, heading, body, art, action, details })
  }
  function problem(p) {
    const text = esc(p.name)
    if (Number.isInteger(p.contest) && /^[A-Za-z0-9]+$/.test(p.index)) {
      return link((p.contest >= 100000 ? 'gym/' : 'contest/') + p.contest + '/problem/' + p.index, text)
    }
    return text
  }
  const { first, solved, highest, persistence: p, days, rounds, best } = d
  const ac = solved[0]
  const greeting = `<p>嗨，<strong>${esc(d.handle)}</strong>。${first ? `${date(first.time)} ${clock(first.time)}，你按下了这一年的第一次提交。` : '这一年，公开记录里没有找到你的提交。'}</p>`
  add(
    '出发的那天',
    first
      ? `${num(d.total)} 次提交，<br>写下 <em>${solved.length}</em> 道答案。`
      : '车票已留好，<br>等你<em>出发。</em>',
    greeting +
      (first
        ? stats([
            [days.length, '活跃天数'],
            [d.tried, '尝试题数'],
            [rate(d.acs, d.total), '提交通过率'],
          ])
        : '<p>有些年份适合在站台上歇一歇。也可以换个年份，找找你留在别处的脚印。</p>'),
    picture(0, `${d.year} · 乘着夏风出发`),
    first ? '查看提交分布' : '换个年份',
    first
      ? () =>
          rows(d.verdicts.map(([v, n]) => [label(v), n + ' 次'])) +
          '<h3>使用语言</h3>' +
          rows(d.languages.map(([l, n]) => [esc(l), n + ' 次']))
      : null,
  )
  if (first) {
    const m = d.months.indexOf(Math.max(...d.months)) + 1
    add(
      '沿途的日子',
      `最热闹的一站，<br>是 <em>${m} 月。</em>`,
      `<p>那个月，你向 Codeforces 发出了 <strong>${d.months[m - 1]}</strong> 次提交。最忙的那天是 ${days[0][0].slice(5).replace('-', ' 月 ')} 日，一共 ${days[0][1]} 次。</p>
      <p>${d.streak > 1 ? `直到 ${date(d.streakEnd)}，你连续 <strong>${d.streak}</strong> 天都来打了卡。` : '每一个亮起的日子，都有你来过的痕迹。'}</p>`,
      bars(d.months, '月'),
      '查看刷题日历',
      () => calendar(d),
    )
    add(
      '第一抹绿',
      ac ? `从第一个<br><em>Accepted</em> 开始。` : '还差一点，<br><em>就到站了。</em>',
      ac
        ? `<p>${date(ac.ac)} ${clock(ac.ac)}，<strong>${problem(ac)}</strong> 成了你这一年第一道通过的题。</p>
      <p>${solved.length > 1 ? `这之后，又有 <strong>${solved.length - 1}</strong> 道题等来了属于它们的绿色。` : '只有你知道，这一抹绿色背后藏着多少行草稿。'}</p>`
        : `<p>这一年，你试过 <strong>${d.tried}</strong> 道题。第一道是 ${problem(first)}。还没有 AC，也值得把这次出发记下来。</p>`,
      ac
        ? `<div class="receipt"><small>CODEFORCES　/　${d.year}</small><strong>✓ Accepted</strong>${esc(ac.name)}<hr>${date(ac.ac)}　${clock(ac.ac)}　·　第 ${ac.attempts.length} 次提交</div>`
        : picture(2, '下一次，再试一试'),
      ac ? '翻阅通过的题目' : '',
      ac ? () => rows(solved.map((p) => [problem(p), date(p.ac)])) : null,
    )
  }
  if (d.harvest.length >= 2) {
    const group = d.harvest,
      firstAC = group[0],
      lastAC = group.at(-1)
    const picks = group.length > 4 ? [firstAC, group[1], lastAC] : group
    add(
      '满载而归',
      `${date(firstAC.ac)}，<br>一天解出 <em>${group.length}</em> 题。`,
      `<p>按年内首次通过的日期算，这一天收获最多。${clock(firstAC.ac)}，第一道是 ${problem(firstAC)}。</p>
      <p>到 ${clock(lastAC.ac)}，你又把 ${problem(lastAC)} 收进了行囊。</p>`,
      ticket(
        '当日车票　/　' + date(firstAC.ac),
        picks.map((q) => [clock(q.ac), esc(q.name)]),
        group.length > 4 ? '节选自当天的 ' + group.length + ' 道题' : '按本年度首次 AC 时间排列',
      ),
      '查看当天的题目',
      () => rows(group.map((q) => [problem(q), clock(q.ac)])),
    )
  }
  if (d.clean.length && solved.length >= 2) {
    const hardest = d.clean.reduce((a, b) => ((b.level || 0) > (a.level || 0) ? b : a))
    add(
      '一发命中',
      `有 <em>${d.clean.length}</em> 道题，<br>一次就过了。`,
      `<p>这一年你解出了 ${solved.length} 道题。其中 <strong>${rate(d.clean.length, solved.length)}</strong> 的题，第一次提交就亮了绿灯。</p>
      <p>${hardest.level ? `其中难度最高的是 ${problem(hardest)}，难度 <strong>${hardest.level}</strong>。` : `第一道是 ${date(hardest.ac)} 的 ${problem(hardest)}。`}</p>`,
      dial(d.clean.length / solved.length, rate(d.clean.length, solved.length), '年内首投通过占比'),
      '查看一次通过的题目',
      () => rows(d.clean.map((q) => [problem(q), date(q.ac)])),
    )
  }
  if (p && p.attempts.length > 1) {
    const errors = p.attempts.slice(0, -1)
    const kinds = [...new Set(errors)].map(
      (v) => errors.filter((x) => x === v).length + ' 次 ' + label(v),
    )
    add(
      '不肯放弃的题',
      `第 <em>${p.attempts.length}</em> 次，<br>终于过了！`,
      `<p>这一年，<strong>${problem(p)}</strong> 让你在第一次通过前，按了最多次提交键。</p>
      <p>${date(p.ac)} ${clock(p.ac)}，这一串记录最后，终于出现了 <strong>AC</strong>。</p>`,
      `<div class="verdicts">${p.attempts
        .slice(-12)
        .map(
          (v, i) => `<span style="--order:${i}" class="${v === 'OK' ? 'green' : ''}">${label(v)}</span>`,
        )
        .join('')}</div>`,
      '查看尝试记录',
      () =>
        '<p>' + kinds.join('、') + '</p>' + rows(p.attempts.map((v, i) => [`第 ${i + 1} 次`, label(v)])),
    )
  }
  if (d.returns.length && d.returns[0].ac - d.returns[0].time >= 86400) {
    const q = d.returns[0]
    add(
      '再见，老朋友',
      `隔了 <em>${Math.floor((q.ac - q.time) / 86400)}</em> 天，<br>你又回来了。`,
      `<p>${date(q.time)}，你第一次在今年提交了 ${problem(q)}。那次的结果是 ${label(q.attempts[0])}。</p>
      <p>到了 ${date(q.ac)}，你终于通过了它。从第一次提交到通过，这道题在今年等得最久。</p>`,
      ticket(
        '往返车票　/　' + d.year,
        [
          [date(q.time), clock(q.time) + ' · ' + label(q.attempts[0])],
          [date(q.ac), clock(q.ac) + ' · AC'],
        ],
        '两次提交相隔 ' + duration(q.ac - q.time),
      ),
      '查看跨天通过的题目',
      () =>
        '<p>按年内首次提交到首次通过的时间间隔排序，包含中间的休息时间。</p>' +
        rows(d.returns.map((q) => [problem(q), duration(q.ac - q.time)])),
    )
  }
  if (d.tags.length) {
    const [tag, n] = d.tags[0]
    add(
      '算法偏好',
      `常常遇见的，<br>是 <em>${esc(tag)}。</em>`,
      `<p>你通过了 <strong>${n}</strong> 道带有这个标签的题。所有通过的题目里，一共藏着 ${d.tags.length} 种算法标签。</p>
      <p>${d.languages.length ? `写下这些提交时，最常用的语言是 <strong>${esc(d.languages[0][0])}</strong>。` : ''}</p>`,
      ranking(d.tags),
      '翻开全部标签',
      () => rows(d.tags.map(([t, n]) => [esc(t), n + ' 题'])),
    )
  }
  if (highest) {
    const levels = [...new Set(solved.map((p) => p.level).filter(Boolean))].sort((a, b) => b - a)
    add(
      '翻过那座山',
      `你的最高峰，<br>题目难度 <em>${highest.level}。</em>`,
      `<p>${date(highest.ac)}，你解出了 <strong>${problem(highest)}</strong>。这是你这一年通过的题里，有难度标注的最高一档。</p>
      <p>站到这里再回头看，来时的路，已经那么长了。</p>`,
      picture(1, '这一颗星，送给登顶的你'),
      '查看题目难度分布',
      () =>
        rows(
          levels
            .map((l) => ['难度 ' + l, solved.filter((p) => p.level === l).length + ' 题'])
            .concat([['未标注', solved.filter((p) => !p.level).length + ' 题']]),
        ),
    )
  }
  if (d.starts.length) {
    const quick = d.starts[0]
    const raceName = (s) => rounds.find((r) => r.contest === s.contest)?.name || 'Contest ' + s.contest
    add(
      '开场冲刺',
      `开赛后 <em>${duration(quick.elapsed)}</em>，<br>第一题，过了！`,
      `<p>${date(quick.time)}，在 ${esc(raceName(quick))} 上，${problem(quick)} 帮你拿下了今年最快的一次开场 AC。</p><p>今年有 <strong>${d.starts.length}</strong> 场比赛留下了正式参赛时的通过记录，其中 ${d.starts.filter((s) => s.elapsed < 300).length} 场在前 5 分钟就有了收获。</p>`,
      `<div class="stopwatch"><small>FIRST AC　 /　 ${d.year}</small><b>${[Math.floor(quick.elapsed / 3600), Math.floor((quick.elapsed % 3600) / 60), quick.elapsed % 60].map(pad).join(':')}</b><span>时　 /　 分　 /　 秒</span></div>`,
      '查看开场用时',
      () =>
        '<p>每场取年内正式参赛提交中最早的 AC，按开赛后经过的时间排序，包含团队参赛。</p>' +
        rows(d.starts.map((s) => [esc(raceName(s)) + ' · ' + problem(s), duration(s.elapsed)])),
    )
  }
  if (rounds.length) {
    const gain = best.rating - best.old
    add(
      '赛场起伏',
      `<em>${rounds.length}</em> 场计分赛，<br>一路起起落落。`,
      `<p>${gain > 0 ? `涨分最多的那一场是 <strong>${esc(best.name)}</strong>，一次涨了 ${gain} 分。` : '每一场结束，榜单上的数字都会定格。下一场，你又回到了起跑线。'}</p>` +
        milestone(rounds) +
        stats([
          [diff(d.end - d.initial), '净变化'],
          [score(Math.max(d.initial, d.peak.rating)), '年度最高分'],
          ['#' + Math.min(...rounds.map((r) => r.rank)), '最好名次'],
        ]),
      curve(d),
      '查看每场比赛',
      () =>
        rows(
          rounds.map((r) => [
            date(r.time) + ' · ' + link('contest/' + Number(r.contest), esc(r.name)) + ' · #' + r.rank,
            `${score(r.old, r.old === 0)} → ${score(r.rating)} <span class="delta">(${diff(r.rating - r.old)})</span>`,
          ]),
        ),
    )
  }
  if (first) {
    const h = d.hours.indexOf(Math.max(...d.hours))
    add(
      '你的生物钟',
      `<em>${pad(h)}:00</em> 到 ${pad(h)}:59，<br>是你的主场。`,
      `<p>在这个小时里，你总共提交了 <strong>${d.hours[h]}</strong> 次。</p><p>${d.late ? `有 <strong>${d.late}</strong> 次提交落在凌晨 0 点到 5 点之间。${date(d.night.time)} ${clock(d.night.time)}，你还在写 ${problem(d.night)}。` : '这一年，凌晨零点到五点没有提交记录。夜深了，就把难题留给明天吧。'}</p>`,
      picture(2, '星星还醒着，夜车还在开'),
      '查看 24 小时分布',
      () =>
        bars(d.hours, '时') +
        rows(d.hours.map((n, i) => [pad(i) + ':00 – ' + pad(i) + ':59', n + ' 次'])),
    )
  }
  if (d.waiting.length) {
    const q = d.waiting[0]
    add(
      '未完待续',
      `留了 <em>${d.waiting.length}</em> 张书签，<br>给下一次灵感。`,
      `<p>这几页还折着角。${d.year} 年，你试过这些题，还没等到当年的绿灯。</p><p>还记得 ${problem(q)} 吗？${q.attempts.length > 1 ? '你试了 ' + q.attempts.length + ' 次，最后一次是 ' : '你在 '}${date(q.lastTry)}${q.attempts.length > 1 ? '。' : '提交过一次。'}也许今天再看，会有不同的想法。</p>`,
      ticket(
        '留给下次的题目',
        d.waiting.slice(0, 3).map((q) => [q.attempts.length + ' 次', esc(q.name)]),
        '按年内提交次数排列',
      ),
      '查看全部书签',
      () =>
        '<p>只看所选年份，其他年份可能已经通过。点击题名可回到 Codeforces。</p>' +
        rows(d.waiting.map((q) => [problem(q), q.attempts.length + ' 次'])),
    )
  }
  add(
    '寄往明年',
    `写给 <em>${d.year + 1}</em> 年的你。`,
    `<p>${d.last ? `手记暂时停在 ${date(d.last.time)} ${clock(d.last.time)}，最后一行写着「${problem(d.last)}」。` : '这一页还留着大片空白，足够写下一个新故事。'}</p><p>${d.retries.length ? `如果明年又遇到难题，记得今年的你曾把 <strong>${d.retries.length}</strong> 道没能一次通过的题，写成了 Accepted。` : '愿你常常遇见好题，也给自己留一点看风景的时间。'}下一站，见！</p>` +
      `<div class="actions"><button class="primary" data-action="poster">保存年度海报</button>${button('share', '复制链接')}${button('restart', '重新出发')}</div>`,
    picture(3, '来自猫头鹰列车长的信'),
  )
  return pages
}
