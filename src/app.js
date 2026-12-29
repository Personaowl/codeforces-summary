import { currentYear, validHandle, summarize, date } from './data.js'
import { load, clearCache } from './api.js'
import { chapters } from './story.js'
import { poster } from './poster.js'
import { rankAt, score } from './rating.js'

const $ = (s) => document.querySelector(s)
const year = $('#year'),
  handle = $('#handle'),
  popup = $('#popup'),
  audio = $('audio')
const query = new URLSearchParams(location.search)
const now = currentYear()
for (let i = now; i >= 2010; i--) year.add(new Option(i, i))
if (+query.get('year') >= 2010 && +query.get('year') <= now && Number.isInteger(+query.get('year')))
  year.value = +query.get('year')
year.onchange = () => ($('#edition').textContent = year.value)
year.onchange()
for (let i = 0; i < 26; i++) {
  const el = document.createElement('i')
  el.style.cssText = `left:${Math.random() * 97}%;top:${Math.random() * 92 + 4}%;animation-delay:-${Math.random() * 7}s;--size:${5 + Math.random() * 12}px`
  $('#glints').append(el)
}
let book,
  pages = [],
  current = 0,
  active,
  timer
function toast(message) {
  $('#toast').textContent = message
  $('#toast').hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => ($('#toast').hidden = true), 3000)
}
function modal(title, html) {
  $('#dialogTitle').textContent = title
  $('#contents').innerHTML = html
  popup.showModal()
  popup.scrollTop = 0
}
$('#dismiss').onclick = () => popup.close()
popup.onclick = (e) => {
  if (e.target === popup) {
    const r = popup.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      popup.close()
  }
}
$('#infoBtn').onclick = () =>
  modal(
    '关于这趟旅程',
    `<p>输入公开的 Codeforces 用户名，选择年份，猫头鹰列车长就会为你装订一本算法手记。无需登录。</p>
  <h3>怎样翻阅</h3><p>左右滑动，按方向键，或使用下方的翻页按钮。点击页码可跳到任意一站，在最后一页保存海报。</p>
  <h3>数字从哪里来</h3><p>浏览器直接读取 <a href="https://codeforces.com/apiHelp/methods" target="_blank" rel="noopener">Codeforces 公开 API</a>。按北京时间自然年统计，计分赛按评分更新时间归年。通过题数按当年题目去重，包含以前做过的题。尝试次数只算当年首次通过前的记录，含通过那一次。题目可有多个标签。</p>
  <p>当年报告缓存 15 分钟，往年缓存 24 小时。分享链接包含用户名和年份。本站为非官方项目。</p>
  <div class="actions"><button class="link" data-action="clear">清除本地缓存</button>${book ? '<button class="link" data-action="refresh">刷新数据</button>' : ''}</div>`,
  )
audio.volume = 0.32
$('#sound').onclick = async () => {
  if (!audio.paused) audio.pause()
  else
    try {
      await audio.play()
    } catch {
      toast('暂时不能播放音乐，请稍后再试。')
    }
}
function soundState() {
  const playing = !audio.paused
  $('#sound').setAttribute('aria-pressed', playing)
  $('#sound').title = playing ? '暂停音乐' : '播放音乐'
  $('#sound').setAttribute('aria-label', $('#sound').title)
}
audio.onplay = audio.onpause = soundState

function busy(on) {
  $('#travel').hidden = on
  $('#loading').hidden = !on
  if (on) $('#cancel').focus({ preventScroll: true })
}
function urlFor(d) {
  const url = new URL(location.href)
  url.search = ''
  url.hash = ''
  if (d) {
    url.searchParams.set('handle', d.handle)
    url.searchParams.set('year', d.year)
  }
  return url
}
function home() {
  $('#toast').hidden = true
  active?.abort()
  active = null
  busy(false)
  book = null
  pages = []
  current = 0
  $('#spread').replaceChildren()
  popup.close()
  $('#error').hidden = true
  document.body.className = ''
  $('#cover').hidden = false
  $('#reader').hidden = true
  history.replaceState(null, '', urlFor())
  window.scrollTo(0, 0)
}
$('#home').onclick = home
$('#cancel').onclick = () => {
  home()
  handle.focus()
}
function fail(message) {
  $('#error').textContent = message
  $('#error').hidden = false
  handle.focus()
}
handle.oninput = () => ($('#error').hidden = true)
async function openBook(refresh = false) {
  const h = handle.value.trim(),
    y = Number(year.value)
  if (!validHandle(h)) return fail('请输入正确的 Handle，只能包含英文、数字、点、下划线和短横线。')
  const controller = (active = new AbortController())
  const postcard = new Image()
  postcard.src = './assets/stops.webp'
  $('#error').hidden = true
  busy(true)
  try {
    const data = await load(h, y, controller.signal, (t) => ($('#loading p').textContent = t), refresh)
    if (controller !== active) return
    book = summarize(data)
    pages = chapters(book)
    $('#rail div').innerHTML = pages.map(() => '<i></i>').join('')
    history.replaceState(null, '', urlFor(book))
    $('#cover').hidden = true
    $('#reader').hidden = false
    show(0)
  } catch (e) {
    if (controller.signal.aborted) return
    busy(false)
    fail(e.message)
  } finally {
    if (controller === active) {
      active = null
      busy(false)
    }
  }
}
$('#travel').onsubmit = (e) => {
  e.preventDefault()
  openBook()
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
function bindCurve(paper) {
  const slider = paper.querySelector('.curve input')
  if (!slider) return
  const dots = paper.querySelectorAll('.curve circle')
  let selected
  slider.oninput = () => {
    const index = slider.valueAsNumber
    const race = book.rounds[index - 1]
    const delta = race && race.rating - race.old
    const value = race?.rating ?? book.initial
    const rank = rankAt(value)
    const name = !race && !value ? 'Unrated' : rank.name
    const label = race ? `${date(race.time)} · ${race.name}` : '赛前起点'
    const change = race ? ` (${delta > 0 ? '+' : ''}${delta})` : ''
    selected?.classList.remove('selected')
    selected = dots[index]
    selected.classList.add('selected')
    const output = paper.querySelector('.curve output')
    output.innerHTML = `<span class="rank-line">${score(value, !race && !value)} · ${name}${change}</span>`
    output.append(label)
    slider.style.accentColor = rank.color
    slider.setAttribute('aria-valuetext', `${label} ${value} ${name}${change}`)
  }
  slider.oninput()
}
function show(i) {
  if (!book || i < 0 || i >= pages.length) return
  $('#toast').hidden = true
  popup.close()
  const spread = $('#spread')
  if (spread.firstElementChild && current === i) return
  const direction = current > i ? -1 : 1
  const previous = spread.firstElementChild
  const oldBounds = previous?.getBoundingClientRect()
  const nav = $('#reader nav')
  const oldNavY = previous && nav.getBoundingClientRect().top
  const rail = $('#rail')
  rail.style.setProperty('--progress', (100 * i) / (pages.length - 1) + '%')
  Array.from(rail.querySelectorAll('i')).forEach((stop, index) =>
    stop.classList.toggle('visited', index <= i),
  )
  const p = pages[i]
  document.body.className =
    'reading ' +
    (['赛场起伏', '翻过那座山', '不肯放弃的题', '开场冲刺', '再见，老朋友'].includes(p.title)
      ? 'sunset'
      : ['你的生物钟', '未完待续'].includes(p.title)
        ? 'night'
        : 'day')
  spread.innerHTML = `<div class="paper">
    <section class="words">
    <div class="station">${book.year}　/　${String(i + 1).padStart(2, '0')}　${p.title}</div>
    <h2 tabindex="-1">${p.heading}</h2>
    ${p.body}
    ${p.action ? `<button class="link" data-action="details">${p.action} <svg><use href="#next"/></svg></button>` : ''}
    </section><aside>${p.art}</aside></div>`
  current = i
  bindCurve(spread.firstElementChild)
  $('#menu span').textContent = `${i + 1} / ${pages.length}`
  $('#prev').disabled = !i
  $('#nextPage').disabled = i === pages.length - 1
  const title = $('#spread h2')
  if (!reducedMotion.matches) {
    const paper = spread.firstElementChild
    const ease = 'cubic-bezier(.2,.8,.25,1)'
    // Keep one outgoing sheet for the turn. Repeated taps discard earlier sheets.
    if (previous && oldBounds.top >= 0 && window.scrollY < 5) {
      const bounds = paper.getBoundingClientRect()
      const navShift = oldNavY - nav.getBoundingClientRect().top
      if (Math.abs(navShift) > 1)
        nav.animate([{ transform: `translateY(${navShift}px)` }, { transform: 'none' }], {
          duration: 440,
          easing: ease,
        })
      previous.getAnimations().forEach((animation) => animation.cancel())
      previous.inert = true
      previous.classList.add('departing')
      previous.style.top = oldBounds.top - bounds.top + 'px'
      spread.append(previous)
      const fade = previous.animate(
        [
          { opacity: 1, transform: 'none' },
          {
            opacity: 0,
            transform: `translateX(${-direction * 6}%) rotateY(${direction * 8}deg) scale(.97)`,
          },
        ],
        { duration: 310, easing: 'ease-out', fill: 'forwards' },
      )
      fade.onfinish = () => previous.remove()
    }
    paper.animate(
      [
        {
          opacity: 0,
          transform: previous
            ? `translateX(${direction * 9}%) rotateY(${-direction * 13}deg)`
            : 'translateY(28px) scale(.935)',
        },
        { opacity: 1, transform: 'none' },
      ],
      { duration: previous ? 490 : 680, easing: ease },
    )
    for (const el of title.querySelectorAll('em')) {
      if (!/^\d+$/.test(el.textContent)) continue
      const goal = Number(el.textContent),
        start = performance.now()
      function tick(t) {
        const progress = Math.max(0, Math.min(1, (t - start) / 630))
        el.textContent = Math.round(goal * (1 - (1 - progress) ** 3))
        if (progress < 1 && paper === spread.firstElementChild) requestAnimationFrame(tick)
      }
      if (goal > 10 && i !== pages.length - 1) {
        el.setAttribute('aria-label', goal)
        el.classList.add('counting')
        el.style.setProperty('--digits', String(goal).length)
        requestAnimationFrame(tick)
      }
    }
  }
  window.scrollTo(0, 0)
  $('#spread h2').focus({ preventScroll: true })
}
$('#prev').onclick = () => show(current - 1)
$('#nextPage').onclick = () => show(current + 1)
$('#menu').onclick = () =>
  modal(
    '旅程目录',
    pages
      .map(
        (p, i) =>
          `<button class="stop ${current === i ? 'here' : ''}" data-page="${i}">${String(i + 1).padStart(2, '0')}　${p.title}</button>`,
      )
      .join(''),
  )
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button')
  if (!el) return
  if (el.dataset.page !== undefined) return show(+el.dataset.page)
  switch (el.dataset.action) {
    case 'details': {
      const p = pages[current]
      return p.details ? modal(p.action.replace(/^(查看|翻开|翻阅)/, ''), p.details()) : home()
    }
    case 'restart':
      return home()
    case 'refresh':
      home()
      return openBook(true)
    case 'clear':
      try {
        clearCache()
        popup.close()
        toast('已清除本地报告缓存')
      } catch {
        el.textContent = '浏览器未开放缓存'
      }
      break
    case 'poster':
      el.disabled = true
      try {
        await poster(book)
        toast('海报已生成，请在下载中查看')
      } catch {
        toast('生成失败，请刷新后再试')
      } finally {
        el.disabled = false
      }
      break
    case 'share':
      try {
        await navigator.clipboard.writeText(urlFor(book).href)
        toast('已复制报告链接')
      } catch {
        modal('复制报告链接', '<input readonly aria-label="报告链接">')
        $('#contents input').value = urlFor(book).href
        $('#contents input').select()
      }
  }
})
document.addEventListener('keydown', (e) => {
  if (!book || popup.open || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.target.matches('input[type=range]') && e.key !== 'Escape') return
  if (e.key === 'ArrowRight') show(current + 1)
  if (e.key === 'ArrowLeft') show(current - 1)
  if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault()
    show(e.key === 'Home' ? 0 : pages.length - 1)
  }
  if (e.key === 'Escape') home()
})
let touch
$('#reader').addEventListener(
  'touchstart',
  (e) => (touch = e.touches.length === 1 && !e.target.closest('input') ? e.touches[0] : null),
  { passive: true },
)
$('#reader').addEventListener('touchend', (e) => {
  if (!touch || popup.open) return
  const dx = e.changedTouches[0].clientX - touch.clientX,
    dy = e.changedTouches[0].clientY - touch.clientY
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) show(current - Math.sign(dx))
  touch = null
})
if (query.has('handle')) {
  handle.value = query.get('handle')
  openBook()
}
