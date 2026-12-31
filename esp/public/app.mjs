import { updateTrace, resetTrace } from './scope.mjs'
import { lessons, inspect } from './lessons.mjs'
import { plain, Receiver } from './serial.mjs'
import { questions, explain } from './study.mjs'
import { plot } from './plot.mjs'
import { expectedFor } from './trace.mjs'

import { $, icon } from './common.mjs'
const receiver = new Receiver()
const supported = window.isSecureContext && !!navigator.serial?.requestPort
const connect = $('connect')
const buildChoice = $('expectedBuild')
function indicator(text, active = false) {
  $('live').textContent = text
  $('live').classList.toggle('active', active)
  connect.innerHTML = icon('usb') + (active ? '断开连接' : '连接开发板')
}
indicator(supported ? '未连接' : '当前窗口不支持串口')
$('guide').hidden = $('agreement').hidden = $('port').hidden = !supported
$('unavailable').hidden = !!supported
document.querySelector('.copyUrl').onclick = async (e) => {
  const btn = e.currentTarget
  try {
    await navigator.clipboard.writeText(location.href)
    btn.textContent = '已复制，请到电脑浏览器打开'
  } catch {
    btn.textContent = location.href
  }
}
connect.onclick = () => {
  if (receiver.busy) {
    $('port').click()
    return
  }
  if (mode !== 'usb') choose(lesson.id, variant, 'usb')
  $('usb').focus({ preventScroll: true })
  $('modes').scrollIntoView({ block: 'start' })
}
const chapters = [...document.querySelectorAll('[data-id]')]
const modes = [...document.querySelectorAll('[data-mode]')]
let lesson,
  variant,
  mode,
  rows = [],
  offset = 0,
  selected = -1,
  cursor = 0,
  timer,
  paused = false,
  frozen = null
const sample = () => lesson.variants[variant][1]
const view = () => frozen?.rows || rows
const startIndex = () => frozen?.offset ?? offset
// Keep the same input as bench.py for heartbeats. Removing control bytes
// before validation could turn a damaged number into a valid timestamp.
const lines = () => view().map((s) => (lesson.id === 18 ? s : plain(s)).trim())
const matches = (s) => s.toLowerCase().includes($('filter').value.toLowerCase())
const showError = (s) => {
  $('error').hidden = !s
  $('error').textContent = s
}
function render() {
  const items = lines(),
    start = startIndex(),
    out = $('output'),
    nodes = []
  const build = expectedFor(mode === 'demo' ? 'hb-v1' : buildChoice.value)
  updateTrace(lesson.id, mode, items, start, !!timer || !!(receiver.reader && !frozen), build)
  const analysis = inspect(lesson.id, items, start, build)
  $('heading').textContent = analysis.heading
  $('tip').textContent = analysis.tip
  $('result').classList.toggle('warn', analysis.warn)
  $('value').textContent = analysis.value
  $('metric').textContent =
    lesson.id === 11
      ? '最近计数'
      : lesson.id === 18
        ? '心跳记录'
        : analysis.heading.startsWith('最近五行')
          ? '有效值中位数'
          : '最近读数'
  $('caption').textContent = plot($('graph'), lesson.id, items, selected, build)
  $('result').hidden = selected >= 0
  $('detail').hidden = selected < 0
  if (selected >= 0) {
    $('row').textContent = '第 ' + (selected + startIndex() + 1) + ' 行'
    $('meaning').textContent = explain(lesson.id, items[selected], build)
  }
  const painted = receiver.reader && !frozen ? { rows: rows.slice(), offset: start } : null
  items.forEach((s, i) => {
    if (!matches(plain(s))) return
    const b = document.createElement('button'),
      no = document.createElement('span'),
      t = document.createElement('code')
    no.textContent = String(i + startIndex() + 1).padStart(2, '0')
    t.textContent = plain(view()[i]) || ' '
    b.append(no, t)
    b.className = /^(ERROR|OUT)/.test(s) ? 'invalid' : /^Hello|^READY/.test(s) ? 'greeting' : ''
    b.setAttribute('aria-pressed', selected === i)
    b.onclick = () => {
      if (timer) pauseDemo()
      // The receive queue can advance between paint and click. Bind a clicked
      // row to the window the reader actually saw, not its replacement.
      if (receiver.busy && !frozen) freeze(painted)
      const pos = out.scrollTop
      selected = selected === i ? -1 : i
      render()
      out.scrollTop = pos
      out.querySelectorAll('button')[nodes.indexOf(b)]?.focus({ preventScroll: true })
    }
    nodes.push(b)
  })
  out.replaceChildren(...nodes)
  if (!nodes.length)
    out.textContent = items.length
      ? '没有匹配行，换个关键词试试。'
      : mode === 'usb'
        ? '等待开发板发来消息…'
        : mode === 'paste'
          ? '粘贴后点「分析日志」。'
          : '点「回放」或「单步」开始。'
  out.scrollTop = mode === 'demo' && !cursor ? 0 : out.scrollHeight
  $('total').textContent = ($('filter').value ? nodes.length + ' / ' : '') + items.length + ' 行'
  $('status').textContent =
    mode === 'demo'
      ? timer
        ? '回放中'
        : paused
          ? '已暂停'
          : '示例日志'
      : mode === 'paste'
        ? '本地文本'
        : frozen
          ? '已冻结'
          : receiver.reader
            ? '接收中'
            : receiver.busy
              ? '正在连接'
              : '未连接'
  $('copy').disabled = !nodes.length
  $('save').disabled = !items.length
  $('clear').disabled = !!receiver.busy || !items.length
  $('feedback').textContent = ''
  $('hint').textContent =
    (startIndex() ? '仅保留最近 100 行。' : '') +
    (frozen
      ? '画面已冻结，后台继续接收。点「继续显示」查看最新记录。'
      : $('filter').value
        ? '筛选只影响显示和复制。图表、判断和下载仍包含全部保留行。'
        : '点一行看解释。小图显示最近 10 行。下方可选段排查。')
  $('play').innerHTML = timer ? icon('pause') + '暂停' : icon('play') + (paused ? '继续' : '回放')
  $('step').disabled = !!timer
}
function quiz() {
  const [question, a, b, answer, why] = questions[lesson.id][variant]
  $('prompt').textContent = question
  $('explain').hidden = true
  $('answers').replaceChildren(
    ...[a, b].map((s, i) => {
      const btn = document.createElement('button')
      btn.textContent = s
      btn.onclick = () => {
        for (const child of $('answers').children) child.setAttribute('aria-pressed', btn === child)
        $('explain').hidden = false
        $('explain').textContent = (answer === i ? '答对了。' : '再看一眼记录。') + why
      }
      return btn
    }),
  )
}
function choose(id, v = 0, m = 'demo') {
  if (receiver.busy) return
  resetTrace()
  clearInterval(timer)
  timer = null
  paused = false
  cursor = 0
  lesson = lessons.find((l) => l.id === id) || lessons[0]
  variant = lesson.variants[v] ? v : 0
  mode = m
  $('buildChoice').hidden = lesson.id !== 18 || mode === 'demo'
  if ($('buildChoice').hidden) buildChoice.value = 'hb-v1'
  history.replaceState(
    null,
    '',
    '#' + lesson.id + (mode === 'usb' ? '-usb' : variant ? '-' + variant : ''),
  )
  $('trouble').hidden = mode !== 'usb' || !supported
  $('expected').textContent =
    '只接收 115200 波特的文本。' +
    {
      11: '第 11 章的原版程序约每秒打印一行 cycle=。',
      13: '第 13 章的程序会报告距离或错误。',
      18: '第 18 章的程序每半秒发一行 HB。',
    }[lesson.id]
  chapters.forEach((btn) => btn.setAttribute('aria-pressed', +btn.dataset.id === lesson.id))
  for (const btn of modes) {
    const active = mode === btn.dataset.mode
    btn.setAttribute('aria-pressed', active)
    $(btn.dataset.mode).hidden = !active
  }
  $('inspect').href = 'inspect.html#' + lesson.id
  $('firmware').href = 'firmware.html#' + lesson.id
  $('chapter').href = 'https://bichonworks.2winter.com/' + lesson.link
  $('question').textContent = lesson.title
  $('intro').textContent =
    lesson.intro +
    ($('buildChoice').hidden
      ? ''
      : '预期版本按你原本打算写入的 BUILD_ID 来选。切换后会重新检查当前日志，并清除选段和预览。')
  $('example').replaceChildren(...lesson.variants.map(([label], i) => new Option(label, i)))
  $('example').value = variant
  $('text').value = $('filter').value = ''
  updatePlaceholder()
  $('consent').checked = false
  $('port').disabled = true
  document.querySelector('.challenge').hidden = m !== 'demo'
  rows = m === 'demo' ? [...sample()] : []
  offset = 0
  selected = -1
  frozen = null
  showError('')
  quiz()
  render()
}
function load() {
  const [id, v] = location.hash.slice(1).split('-')
  choose(Number(id), Number(v), v === 'usb' ? 'usb' : 'demo')
}
window.addEventListener('hashchange', load)
chapters.forEach(
  (btn) =>
    (btn.onclick = () => {
      if (+btn.dataset.id !== lesson.id) choose(+btn.dataset.id, 0, mode === 'usb' ? 'usb' : 'demo')
    }),
)
modes.forEach(
  (btn) =>
    (btn.onclick = () => {
      if (btn.dataset.mode !== mode) choose(lesson.id, variant, btn.dataset.mode)
    }),
)
$('example').onchange = () => choose(lesson.id, +$('example').value)
function updatePlaceholder() {
  $('text').placeholder = sample()
    .slice(0, 3)
    .map((s) => s.replace('hb-v1', expectedFor(buildChoice.value)))
    .join('\n')
}
buildChoice.onchange = () => {
  resetTrace()
  updatePlaceholder()
  render()
}
$('filter').oninput = () => {
  selected = -1
  render()
}
$('reset').onclick = () => {
  selected = -1
  render()
}
function pauseDemo() {
  clearInterval(timer)
  timer = null
  paused = cursor > 0 && cursor < sample().length
  render()
}
function advance() {
  if (cursor === sample().length) cursor = 0
  if (!cursor) resetTrace()
  rows = sample().slice(0, ++cursor)
  selected = -1
  if (cursor === sample().length) pauseDemo()
  else render()
}
$('step').onclick = () => {
  advance()
  pauseDemo()
}
$('play').onclick = () => {
  if (timer) return pauseDemo()
  if (!paused) cursor = 0
  paused = false
  timer = setInterval(advance, lesson.id === 11 ? 1000 : 620)
  advance()
}
$('clear').onclick = () => {
  resetTrace()
  rows = []
  cursor = offset = 0
  selected = -1
  $('filter').value = $('text').value = ''
  showError('')
  pauseDemo()
}
$('parse').onclick = () => {
  resetTrace()
  const text = $('text').value
  const all = text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n')
  if (!text.trim() || text.length > 65536 || all.length > 100 || all.some((s) => s.length > 1024)) {
    rows = []
    selected = -1
    render()
    return showError('请粘贴 1～100 行日志。每行最多 1024 个字符，合计不超过 65536 个字符。')
  }
  showError('')
  rows = all
  selected = -1
  $('filter').value = ''
  render()
}
$('text').oninput = () => {
  resetTrace()
  if (rows.length) {
    rows = []
    selected = -1
    render()
  }
  showError('')
}
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(
      view()
        .map(plain)
        .filter((s) => matches(s.trim()))
        .join('\n'),
    )
    $('feedback').textContent = '已复制'
  } catch {
    $('feedback').textContent = '请下载'
  }
}
$('save').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([view().join('\n') + '\n'], { type: 'text/plain' }))
  a.download = `esp32-${mode}-ch${lesson.id}.txt`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function freeze(snapshot) {
  frozen = frozen ? null : snapshot || { rows: rows.slice(), offset }
  selected = -1
  $('hold').textContent = frozen ? '继续显示' : '冻结显示'
  render()
}
$('hold').onclick = () => freeze()
$('consent').onchange = () => {
  $('port').disabled = !$('consent').checked
}
function lock(active) {
  connect.disabled = active
  $('inspect').hidden = $('devices').hidden = $('firmware').hidden = active
  $('guide').hidden = $('agreement').hidden = active
  $('connected').hidden = true
  indicator(active ? '等待选择' : '未连接')
  for (const btn of [...chapters, ...modes, $('consent')]) btn.disabled = active
  $('port').disabled = true
  $('port').textContent = active ? '正在选择…' : '选择串口'
  $('hold').hidden = true
}
let frame
$('port').onclick = async () => {
  if (receiver.busy) {
    connect.disabled = true
    $('port').disabled = true
    receiver.stop()
    return
  }
  if (!supported || !$('consent').checked || mode !== 'usb') return
  showError('')
  lock(true)
  try {
    await receiver.open(
      navigator.serial,
      (info) => {
        resetTrace()
        connect.disabled = false
        indicator('接收中', true)
        $('connected').hidden = false
        const hex = (n) => n.toString(16).toUpperCase().padStart(4, '0')
        $('identity').textContent =
          '115200 波特' +
          (info.usbVendorId != null && info.usbProductId != null
            ? ' · USB VID:PID ' +
              hex(info.usbVendorId) +
              ':' +
              hex(info.usbProductId) +
              '（USB 接口标识，不能据此判断芯片型号）'
            : '')
        rows = []
        offset = 0
        selected = -1
        frozen = null
        $('filter').value = ''
        $('hold').hidden = false
        $('hold').textContent = '冻结显示'
        $('port').disabled = false
        $('port').textContent = '停止接收'
        render()
      },
      (line) => {
        if (rows.length >= 100) {
          rows.shift()
          offset++
        }
        rows.push(line)
        if (!frame && !frozen)
          frame = requestAnimationFrame(() => {
            frame = null
            render()
          })
      },
    )
  } catch (e) {
    showError(
      e.name === 'SecurityError'
        ? '当前浏览器限制了串口访问。请在桌面 Chrome 或 Edge 的独立标签页中打开本站。'
        : e.name === 'NotFoundError'
          ? '已取消选择。可以继续使用示例。'
          : e.message === 'disconnected'
            ? '已断开，请检查 USB 连接后重新选择串口。'
            : e.message === 'long'
              ? '单行过长，已停止。只支持本书的短文本输出。'
              : '无法打开串口或连接已断开。检查数据线，关闭占用串口的软件后重试。',
    )
  } finally {
    if (frozen) {
      frozen = null
      selected = -1
      showError($('error').textContent + ' 已停止接收，显示最后收到的记录。')
    }
    $('consent').checked = false
    lock(false)
    render()
  }
}
window.addEventListener('pagehide', () => {
  if (receiver.busy) receiver.stop()
  if (timer) pauseDemo()
})
load()
if (new URLSearchParams(location.search).get('review') === '1' && mode === 'demo')
  requestAnimationFrame(() => $('jumpTrace').click())
