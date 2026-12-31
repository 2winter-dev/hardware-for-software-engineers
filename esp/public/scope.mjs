import { $ } from './common.mjs'
import { snapshot, sliceOf, analyze, taskText, unit, sources } from './trace.mjs'
import { archive } from './archive.mjs'

const chart = $('tracePlot')
$('jumpTrace').onclick = () => $('trace').scrollIntoView()
let live = null,
  pinned = null,
  running = false
let first = 0,
  last = 0,
  focus = -1,
  anchor = -1,
  alertIndex = -1,
  report = null
const data = () => pinned || live
function close() {
  report = null
  $('review').hidden = true
  $('packet').textContent = $('sent').textContent = ''
}
export function resetTrace() {
  pinned = null
  anchor = focus = alertIndex = -1
  close()
}
export function updateTrace(ch, mode, items, offset, active, expectedBuild) {
  live = snapshot(ch, mode, items, offset, expectedBuild)
  running = active
  if (!pinned) {
    first = 0
    last = items.length - 1
    focus = -1
    draw()
  } else status()
}
function status() {
  $('tracking').textContent =
    sources[data().source] +
    (data().expectedBuild ? ' · 预期 ' + data().expectedBuild : '') +
    (pinned
      ? running
        ? ' · 已固定，后台仍在更新'
        : ' · 选段已固定'
      : running
        ? ' · 实时更新'
        : '')
  $('follow').hidden = !pinned
}
function pin() {
  if (!pinned) pinned = live
  status()
}
function select(a, b, index = -1) {
  pin()
  first = Math.min(a, b)
  last = Math.max(a, b)
  focus = index
  draw()
}
function draw() {
  const r = data()
  if (!r) return
  const count = r.rows.length
  $('jumpTrace').hidden = $('trace').hidden = !count
  if (!count) return
  status()
  const full = analyze(r)
  const selection = sliceOf(r, first, last)
  const part = analyze(selection)
  const restarted =
    r.chapter === 13 && selection.rows.some(([kind], i) => i > 0 && kind === 'ready')
  const start = r.first
  for (const [id, v] of [
    ['firstLine', first],
    ['lastLine', last],
  ]) {
    const input = $(id)
    input.min = start
    input.max = start + count - 1
    input.value = v + start
  }
  $('quantity').textContent = unit[r.chapter]
  $('statistics').textContent = part.stats.join(' · ')
  $('locate').disabled = !full.alerts.length
  $('locate').textContent = full.alerts.length ? '定位异常 · ' + full.alerts.length : '暂无异常行'
  $('traceNote').textContent = [
    part.alerts.length ? '选段中 ' + part.alerts.length + ' 行需复查。' : '',
    ...part.alerts.slice(0, 2).map((e) => '第 ' + e.line + ' 行，' + e.reason + '。'),
    restarted ? '选段中途出现 READY。这里统计整个选段，建议分开选取初始化前后的读数。' : '',
    part.note,
  ].join('')
  $('traceNote').hidden = !$('traceNote').textContent
  $('tracePoint').textContent =
    focus >= 0
      ? '第 ' +
        (focus + start) +
        ' 行 · ' +
        part.points[focus - first].caption +
        (r.chapter === 18 && focus === first && full.points[focus].n !== null
          ? ' · 前一帧在选段外，未计入间隔'
          : '')
      : '横轴是原始行号。' +
        (r.chapter === 18
          ? '每个点是两帧间隔。绿色带表示 475～525 ms，只统计选段内的间隔。'
          : r.chapter === 13
            ? '叉号表示无效或无法识别的记录。'
            : '纵轴是程序打印的计数，无法据此确认灯的亮度。')
  graph(full.points, r.chapter)
  if (!$('review').hidden) preview()
}
function graph(points, ch) {
  const width = Math.max(260, chart.clientWidth),
    end = width - 24
  const x = (i) =>
    points.length === 1 ? (end + 56) / 2 : 56 + (i * (end - 56)) / (points.length - 1)
  const numbers = points.filter((p) => p.n !== null).map((p) => p.n)
  const scale = ch === 18 ? [450, 550] : ch === 11 ? [0] : []
  const lo = Math.min(...numbers, ...scale),
    hi = Math.max(...numbers, ...scale)
  const bottom = lo === hi ? lo - 1 : lo,
    top = lo === hi ? hi + 1 : hi
  const y = (n) => 124 - ((n - bottom) * 104) / (top - bottom)
  chart.setAttribute('viewBox', `0 0 ${width} 158`)
  const label = (n) =>
    n >= 1000000
      ? (n / 1000000).toFixed(1) + 'M'
      : n > 99999
        ? (n / 1000).toFixed(0) + 'k'
        : Number.isInteger(n)
          ? n
          : n.toFixed(1)
  let s = ''
  if (ch === 18)
    s += `<rect x="54" y="${y(525)}" width="${end - 52}" height="${y(475) - y(525)}" class="tolerance"/>`
  if (pinned)
    s += `<rect x="${x(first) - 5}" y="6" width="${x(last) - x(first) + 10}" height="131" rx="4" class="selection"/>`
  if (numbers.length) {
    for (const n of top - bottom <= 2 ? [top, bottom] : [top, (top + bottom) / 2, bottom]) {
      if (n < 0) continue
      s += `<path class="guide" d="M53 ${y(n)}H${end}"/><text x="44" y="${y(n) + 4}" text-anchor="end">${label(n)}</text>`
    }
  } else s += `<text x="${width / 2}" y="58" text-anchor="middle">等待可用读数</text>`
  let prior = null
  const tick = Math.max(1, Math.ceil(points.length / Math.floor(width / 70)))
  points.forEach(({ n, bad, line }, i) => {
    const a = x(i),
      b = n === null ? 108 : y(n)
    if (n !== null && prior !== null)
      s += `<path class="curve" d="M${x(i - 1)} ${y(prior)} L${a} ${b}"/>`
    if (n !== null)
      s += `<circle class="${bad ? 'anomaly' : 'sample'}" cx="${a}" cy="${b}" r="${bad ? 5 : points.length > 40 ? 2 : 4}"/>`
    else if (bad) s += `<path class="cross" d="M${a - 4} 104l8 8m0-8-8 8"/>`
    if (i === focus) s += `<circle class="cursor" cx="${a}" cy="${b}" r="8"/>`
    if (i === 0 || i === points.length - 1 || (i % tick === 0 && points.length - 1 - i >= tick / 2))
      s += `<text x="${a}" y="151" text-anchor="middle">${line}</text>`
    prior = n
  })
  // Coordinates, axis labels, and line numbers are numeric. No serial text is markup.
  chart.innerHTML = s
}
function position(e) {
  const rect = chart.getBoundingClientRect(),
    max = data().rows.length - 1
  const ratio =
    (((e.clientX - rect.left) * Math.max(260, rect.width)) / rect.width - 56) /
    (Math.max(260, rect.width) - 80)
  return Math.max(0, Math.min(max, Math.round(ratio * max)))
}
chart.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return
  chart.setPointerCapture(e.pointerId)
  anchor = position(e)
  alertIndex = -1
  select(anchor, anchor, anchor)
}
chart.onpointermove = (e) => {
  if (anchor < 0 || !chart.hasPointerCapture(e.pointerId)) return
  const i = position(e)
  if (focus !== i) select(anchor, i, i)
}
chart.onlostpointercapture = () => {
  anchor = -1
}
for (const id of ['firstLine', 'lastLine']) {
  const input = $(id)
  input.onfocus = pin
  input.onchange = () => {
    const r = data(),
      n = Number(input.value)
    if (!input.value || !Number.isInteger(n)) {
      draw()
      return
    }
    const i = Math.min(r.rows.length - 1, Math.max(0, n - r.first))
    alertIndex = -1
    if (id === 'firstLine') select(i, Math.max(i, last), i)
    else select(Math.min(i, first), i, i)
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter') input.blur()
  }
}
$('follow').onclick = () => {
  resetTrace()
  first = 0
  last = live.rows.length - 1
  draw()
}
$('allLines').onclick = () => {
  alertIndex = -1
  select(0, data().rows.length - 1)
}
$('locate').onclick = () => {
  const r = data(),
    list = analyze(r).alerts
  if (!list.length) return
  alertIndex = (alertIndex + 1) % list.length
  const i = list[alertIndex].line - r.first
  select(list[alertIndex].from, Math.min(r.rows.length - 1, i + 2), i)
}
function preview() {
  const record = sliceOf(data(), first, last)
  const hidden = analyze(record).hidden
  const task = taskText(record)
  report = { record, task }
  $('review').hidden = false
  $('sent').textContent = ''
  $('redacted').textContent =
    '只使用所选的 ' +
    record.rows.length +
    ' 行，已隐藏 ' +
    hidden +
    ' 行中的未知文本或版本名。上方筛选框不影响选段。请核对行号和数字后再分享。'
  $('packet').textContent = task
}
$('agent').onclick = () => {
  pin()
  draw()
  if ($('review').hidden) preview()
  $('review').scrollIntoView({ block: 'nearest' })
}
$('closeReview').onclick = close
$('copyTask').onclick = async () => {
  const current = report
  try {
    await navigator.clipboard.writeText(current.task)
    if (report === current) $('sent').textContent = '已复制，尚未发送'
  } catch {
    if (report === current) $('sent').textContent = '请选中上方文字复制'
  }
}
$('downloadTask').onclick = () => {
  const { record, task } = report
  const link = document.createElement('a')
  link.href = URL.createObjectURL(archive(record, task))
  link.download = `bichon-ch${record.chapter}-L${record.first}-L${record.first + record.rows.length - 1}.zip`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 3000)
}
new ResizeObserver(() => {
  if (data()?.rows.length) graph(analyze(data()).points, data().chapter)
}).observe(chart)
