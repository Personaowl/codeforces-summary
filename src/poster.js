export async function poster(d) {
  const img = new Image()
  img.src = './assets/coast.webp'
  await Promise.all([img.decode(), document.fonts.ready])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1500
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff9e9'
  ctx.fillRect(0, 0, 1080, 1500)
  ctx.drawImage(img, 0, 0, 1080, 608)
  const ink = '#183658',
    red = '#d74a33'
  function print(value, x, y, size, color = ink, display = false, width = 960) {
    ctx.fillStyle = color
    ctx.font =
      (display ? '' : 'bold ') +
      size +
      'px ' +
      (display ? 'Kuaile, ' : '') +
      '"Microsoft YaHei", sans-serif'
    ctx.fillText(value, x, y, width)
  }
  print('Codeforces', 56, 106, 46)
  print('算法手记', 48, 246, 112, ink, true)
  print(d.year + '  /  年度报告', 60, 321, 42)
  ctx.textAlign = 'center'
  print(d.handle, 540, 746, 72, red)
  print(
    d.harvest.length > 1
      ? `单日最多通过 ${d.harvest.length} 题　·　一次通过 ${d.clean.length} 题`
      : '下一站，也一起出发吧。',
    540,
    829,
    39,
    ink,
    true,
  )
  const values = [
    [d.total, '提交次数'],
    [d.solved.length, '通过题数'],
    [d.days.length, '活跃天数'],
    [d.streak, '最长连续天数'],
    [d.rounds.length, '计分比赛'],
    [d.highest?.level || '—', '最高题目难度'],
  ]
  values.forEach(([v, k], i) => {
    const x = 215 + 325 * (i % 3),
      y = i < 3 ? 998 : 1199
    print(String(v), x, y, 74, ink, false, 288)
    print(k, x, y + 67, 32, '#46637b')
  })
  ctx.strokeStyle = '#92a6a9'
  ctx.lineWidth = 3
  ctx.setLineDash([12, 12])
  ctx.beginPath()
  ctx.moveTo(70, 1340)
  ctx.lineTo(1010, 1340)
  ctx.stroke()
  print(
    d.rounds.length ? `Rating    ${d.initial}   →   ${d.end}` : '下一站，去遇见新的题目吧。',
    540,
    1434,
    44,
    red,
  )
  const a = document.createElement('a')
  a.download = `Codeforces-${d.handle}-${d.year}.png`
  a.href = canvas.toDataURL('image/png')
  a.click()
}
