// Plot only numeric data. Labels are local constants. Device text is never HTML.
export function plot(svg, id, rows, selected) {
  const recent = rows.slice(-10)
  const item = (s, i) => ({ s, index: rows.length - recent.length + i })
  const data = recent.map(item)
  const nums = data.flatMap(({ s, index }) => {
    const match =
      id === 11
        ? /^cycle=(\d{1,10})$/.exec(s)
        : id === 13
          ? /^(OK|OUT) mm=(\d{1,6})$/.exec(s)
          : /^HB \S+ (\d{1,10}) (\d{1,10})$/.exec(s)
    if (!match) return id === 13 && s.startsWith('ERROR') ? [{ index, bad: true, n: null }] : []
    const n = Number(match.at(-1))
    return [{ index, n, bad: id === 13 && (match[1] === 'OUT' || n < 50 || n > 1000) }]
  })
  const grid = [24, 57, 90].map((y) => `<path class="grid" d="M6 ${y}H378"/>`).join('')
  let content = '',
    caption = ''
  if (id === 11) {
    caption = '按第 11 章程序推算 IO18 的电平，未实测灯光。'
    const x = (i) => 48 + (i * 330) / Math.max(5, nums.length)
    content = '<text x="20" y="30">高</text><text x="20" y="94">低</text>'
    nums.forEach(({ n, index }, i) => {
      const a = x(i),
        b = x(i + 1),
        mid = (a + b) / 2
      content += `<g class="${index === selected ? 'chosen' : ''}"><path class="area" d="M${a} 90V26H${mid}V90Z"/><path class="line" d="M${a} 90V26H${mid}V90H${b}"/><circle cx="${a}" cy="26" r="4"/><text x="${mid}" y="110">${n < 1e4 ? n : '…'}</text></g>`
    })
  } else {
    const heartbeat = id === 18
    const points = heartbeat
      ? nums.slice(1).map(({ n, index }, i) => {
          const dt = (n - nums[i].n) >>> 0
          return { n: dt, index, bad: Math.abs(dt - 500) > 25 }
        })
      : nums
    caption = heartbeat
      ? '相邻心跳的时间差（ms），阴影内为 475～525 ms。'
      : '按收到的顺序画出距离（mm）。叉号表示没有读数。'
    const max = Math.max(heartbeat ? 550 : 300, ...points.map((p) => p.n || 0))
    const min = heartbeat ? Math.min(450, ...points.map((p) => p.n)) : 0
    const y = (n) => 90 - ((n - min) * 62) / (max - min)
    const x = (i) => 30 + (i * 324) / Math.max(1, points.length - 1)
    if (heartbeat)
      content += `<rect class="area" x="4" width="376" y="${y(525)}" height="${y(475) - y(525)}"/>`
    points.forEach(({ n, index, bad }, i) => {
      const a = x(i),
        b = y(n)
      if (n === null) {
        content += `<text class="bad" x="${a}" y="63">×</text>`
        return
      }
      if (i && points[i - 1].n !== null)
        content += `<path class="line" d="M${x(i - 1)} ${y(points[i - 1].n)}L${a} ${b}"/>`
      content += `<g class="${bad ? 'bad' : index === selected ? 'chosen' : ''}"><circle cx="${a}" cy="${b}" r="4"/><text x="${a}" y="${b - 11}">${n > 9999 ? '…' : n}</text></g>`
    })
    if (!points.length) content = ''
  }
  if (!nums.length || !content) content = '<text x="192" y="65">等待读数</text>'
  svg.innerHTML = grid + content
  svg.setAttribute('aria-label', caption)
  return caption
}
