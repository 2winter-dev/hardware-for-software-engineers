import { lessons, inspect } from './lessons.mjs'
import { plain, Receiver } from './serial.mjs'
import { questions, explain } from './study.mjs'
import { plot } from './plot.mjs'

const $ = (id) => document.getElementById(id)
const icon = (name) => `<svg aria-hidden="true"><use href="icons.svg#i-${name}"/></svg>`
document.querySelectorAll('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)))
function theme(dark) {
  document.documentElement.classList.toggle('dark', dark)
  $('theme').innerHTML = icon(dark ? 'sun' : 'moon')
  $('theme').setAttribute('aria-pressed', dark)
}
theme(matchMedia('(prefers-color-scheme: dark)').matches)
try {
  if (localStorage.espTheme) theme(localStorage.espTheme === 'dark')
} catch {}
$('theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark')
  theme(dark)
  try {
    localStorage.espTheme = dark ? 'dark' : 'light'
  } catch {}
}

const receiver = new Receiver()
const supported = window.isSecureContext && !!navigator.serial?.requestPort
if (!supported) {
  $('support').textContent =
    '这里无法使用 Web Serial。请在电脑上用 Chrome 或 Edge 打开本站，或把 IDE 中的输出粘贴到「粘贴日志」。'
  $('agreement').hidden = $('port').hidden = true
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
const lines = () => view().map((s) => plain(s).trim())
const matches = (s) => s.toLowerCase().includes($('filter').value.toLowerCase())
const showError = (s) => {
  $('error').hidden = !s
  $('error').textContent = s
}
function render() {
  const items = lines(),
    out = $('output'),
    nodes = []
  const analysis = inspect(lesson.id, items)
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
  $('caption').textContent = plot($('graph'), lesson.id, items, selected)
  $('result').hidden = selected >= 0
  $('detail').hidden = selected < 0
  if (selected >= 0) {
    $('row').textContent = '第 ' + (selected + startIndex() + 1) + ' 行'
    $('meaning').textContent = explain(lesson.id, items[selected])
  }
  items.forEach((s, i) => {
    if (!matches(s)) return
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
      if (receiver.busy && !frozen) freeze()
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
        : '点一行看解释。图表最多显示最近 10 行，判断使用全部保留行。')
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
  clearInterval(timer)
  timer = null
  paused = false
  cursor = 0
  lesson = lessons.find((l) => l.id === id) || lessons[0]
  variant = lesson.variants[v] ? v : 0
  mode = m
  history.replaceState(null, '', '#' + lesson.id + (variant ? '-' + variant : ''))
  chapters.forEach((btn) => btn.setAttribute('aria-pressed', +btn.dataset.id === lesson.id))
  for (const btn of modes) {
    const active = mode === btn.dataset.mode
    btn.setAttribute('aria-pressed', active)
    $(btn.dataset.mode).hidden = !active
  }
  $('chapter').href = 'https://bichonworks.2winter.com/' + lesson.link
  $('question').textContent = lesson.title
  $('intro').textContent = lesson.intro
  $('example').replaceChildren(...lesson.variants.map(([label], i) => new Option(label, i)))
  $('example').value = variant
  $('text').value = $('filter').value = ''
  $('text').placeholder = sample().slice(0, 3).join('\n')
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
  const [id, v] = location.hash.slice(1).split('-').map(Number)
  choose(id, v)
}
window.addEventListener('hashchange', load)
chapters.forEach(
  (btn) =>
    (btn.onclick = () => {
      if (+btn.dataset.id !== lesson.id) choose(+btn.dataset.id)
    }),
)
modes.forEach(
  (btn) =>
    (btn.onclick = () => {
      if (btn.dataset.mode !== mode) choose(lesson.id, variant, btn.dataset.mode)
    }),
)
$('example').onchange = () => choose(lesson.id, +$('example').value)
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
  rows = []
  cursor = offset = 0
  selected = -1
  $('filter').value = $('text').value = ''
  showError('')
  pauseDemo()
}
$('parse').onclick = () => {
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
function freeze() {
  frozen = frozen ? null : { rows: rows.slice(), offset }
  selected = -1
  $('hold').textContent = frozen ? '继续显示' : '冻结显示'
  render()
}
$('hold').onclick = freeze
$('consent').onchange = () => {
  $('port').disabled = !$('consent').checked
}
function lock(active) {
  for (const btn of [...chapters, ...modes, $('consent')]) btn.disabled = active
  $('port').disabled = true
  $('port').textContent = active ? '正在选择…' : '选择串口'
  $('hold').hidden = true
}
let frame
$('port').onclick = async () => {
  if (receiver.busy) {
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
      () => {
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
      e.name === 'NotFoundError'
        ? '已取消选择。可以继续使用示例。'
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
