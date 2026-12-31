import { $ } from './common.mjs'
import { setupRounds } from './records-ui.mjs'
import {
  checkScan,
  checkPointer,
  examples,
  MeasurementBook,
  demoMeasurements,
  marks,
  signed,
} from './bench.mjs'
import { plain, encodeLine } from './serial.mjs'

const tools = {
  sample: ['白卡往返三次', 13, 4],
  scan: ['I²C 地址扫完了吗？', 13, 2],
  pointer: ['指针该停在哪儿？', 15, 5],
  terminal: ['发一行，等一行', 11, 5],
}
const names = { demo: '模拟', paste: '粘贴', usb: '真机' }
const tabs = [...document.querySelectorAll('[data-tool]')]
const books = Object.fromEntries(Object.keys(names).map((key) => [key, new MeasurementBook()]))
const current = () => books[$('dataSource').value]
const groups = () => current().groups
const trackURL = (key) => {
  const url = new URL(location.href)
  if (key) {
    url.searchParams.set('tool', key)
    url.searchParams.delete('review')
  } else url.searchParams.delete('tool')
  history.replaceState(null, '', url)
}
function label(tag, text) {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}
function drawGroups() {
  const entries = groups()
  const svg = $('distancePlot')
  const max = Math.max(350, ...entries.flatMap((g) => g.points.map((n) => n || 0)))
  const y = (n) => 126 - (108 * n) / max
  const line = (x, y1, x2, y2, kind) => `<path class="${kind}" d="M${x} ${y1}L${x2} ${y2}"/>`
  let drawing = [0, Math.round(max / 2), max]
    .map(
      (v) =>
        line(36, y(v), 443, y(v), 'rule') +
        `<text x="28" y="${y(v) + 4}" text-anchor="end">${v}</text>`,
    )
    .join('')
  const labels = []
  marks.forEach((mark, i) => {
    const left = 46 + 136 * i
    drawing +=
      line(left, y(mark), left + 116, y(mark), 'guide') +
      `<text text-anchor="middle" x="${left + 58}" y="165">${i + 1} · ${mark} mm</text>`
    const g = entries[i]
    if (!g) return
    labels.push(g.points.map((n) => n ?? '未采用').join('、'))
    g.points.forEach((n, j) => {
      const x = left + 10 + j * 24
      const prev = g.points[j - 1]
      if (n == null) drawing += `<path class="cross" d="M${x - 3} 135l6 6m-6 0l6 -6"/>`
      else {
        if (prev != null) drawing += line(x - 24, y(prev), x, y(n), 'path')
        drawing += `<circle cx="${x}" cy="${y(n)}" r="3.5"/>`
      }
    })
  })
  // Only validated numbers and constant labels reach SVG.
  svg.innerHTML = drawing
  svg.setAttribute('aria-label', '白卡三组读数（mm）　' + labels.join('。'))
  const table = document.createElement('table')
  for (const [i, name] of ['位置', '有效', '中位数', '偏差', '跨度'].entries()) {
    if (!i) table.createTHead().insertRow()
    table.tHead.rows[0].append(label('th', name))
  }
  const body = table.createTBody()
  const raw = $('rawGroups')
  raw.replaceChildren()
  marks.forEach((ref, i) => {
    const g = entries[i]
    const row = body.insertRow()
    const vals = g ? [g.valid + '/5', g.median, signed(g.delta), g.span] : []
    row.append(label('th', i === 2 ? '回 150' : String(ref)))
    for (let k = 0; k < 4; k++) row.append(label('td', vals[k] ?? '—'))
    if (g)
      raw.append(
        label('b', '第 ' + (i + 1) + ' 组 · ' + ref + ' mm · ' + g.source),
        label('pre', g.lines.map((s, j) => j + 1 + '  ' + plain(s)).join('\n')),
      )
  })
  if (current().pending) {
    const { rows, interrupted } = current().pending
    raw.append(
      label(
        'b',
        '第 ' +
          (entries.length + 1) +
          ' 组 · ' +
          (interrupted ? '已中断' : '未收满') +
          ' · ' +
          rows.length +
          '/5',
      ),
      label('pre', rows.map((s, j) => j + 1 + '  ' + plain(s)).join('\n') || '尚未收到记录'),
    )
  } else if (!entries.length) raw.append(label('p', '完成一组后，五行原文会出现在这里。'))
  table.createCaption().textContent =
    '白卡记录 · ' + names[$('dataSource').value] + ' · 距离单位 mm'
  $('readings').replaceChildren(table)
  $('interpretation').textContent = current().summary()
}
const help = {}
function refreshCapture(receiver) {
  const source = $('dataSource').value
  const usb = source === 'usb',
    book = current(),
    index = book.groups.length,
    pending = book.pending?.rows.length
  const read = $('takeReading')
  $('fiveRows').hidden = source !== 'paste'
  $('kept').textContent = Object.entries(books)
    .filter(([, b]) => b.groups.length)
    .map(([id, b]) => names[id] + ' ' + b.groups.length + '/3')
    .join(' · ')
  read.textContent =
    index === 3
      ? '三组已完成'
      : pending != null
        ? (book.pending.interrupted ? '已中断 · ' : '采集中 · ') + pending + '/5'
        : usb && !receiver.reader
          ? '去连接测距板 ↑'
          : '采集第 ' + (index + 1) + ' 组 · ' + marks[index] + ' mm'
  read.disabled = index === 3 || pending != null
  $('undoGroup').textContent = pending != null ? '取消本组' : '撤回上一组'
  $('undoGroup').disabled = pending == null && !index
  $('saveGroups').disabled = !index && pending == null
  $('dataSource').disabled = pending != null
  $('captureState').textContent =
    help[source] ||
    (pending != null
      ? '正在等五条完整的新记录。停收或断线时，这一组不会和下次拼接。'
      : index === 3
        ? '三次都记好了。可展开原文或下载记录。'
        : source === 'demo'
          ? '模拟数据里夹着一次离群值和两次无效读数。先采一组，看看跨度有多大。'
          : usb
            ? '请先连接运行第 13 章测距程序的实验板。白卡放稳再点采集。'
            : '遇到错误或空行，请照样保留。')
  drawGroups()
}

const checks = { scan: {}, pointer: {} }
function checkLog(key) {
  const text = $('trialLines').value
  const lines = !text ? [] : text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n')
  const answer =
    text.length > 65536 || lines.length > 1024 || lines.some((s) => s.length > 1024)
      ? {
          title: '记录太长',
          note: '请保留最多 1024 行，每行最多 1024 字符，合计最多 65536 个字符。',
        }
      : (key === 'scan' ? checkScan : checkPointer)(lines)
  $('diagnosis').hidden = false
  $('diagnosis').classList.toggle('issue', !answer.good)
  $('diagnosticTitle').textContent = answer.title
  $('diagnosticHint').textContent = answer.note
}
function openCheck(key) {
  $('checkIntro').textContent =
    key === 'scan'
      ? '用第 7 章的扫描程序检查一块已知模块。看见 found 0x29 后，还要等哪一行？网页只读文字，不在总线上发指令。'
      : '从待机状态开始。到 200 mm 或更近时偏转，退到 250 mm 时归位。越界或报错也会让指针归位。试着找出第一个不合规则的指令。'
  const trial = $('trial'),
    input = $('trialLines'),
    cache = checks[key]
  trial.replaceChildren(...Object.keys(examples[key]).map((s) => new Option(s, s)))
  trial.onchange = () => {
    input.value = examples[key][trial.value]
    cache.value = input.value
    cache.name = trial.value
    checkLog(key)
  }
  input.oninput = () => {
    cache.value = input.value
    cache.name = ''
    trial.selectedIndex = -1
    $('diagnosis').hidden = true
  }
  if (cache.value == null) trial.onchange()
  else {
    input.value = cache.value
    trial.value = cache.name
    checkLog(key)
  }
  $('checkLines').onclick = () => checkLog(key)
}

export function benchControls({ receiver, view, connect, mode, frozen }) {
  let active,
    waitTimer,
    serialSession = 0
  function scrollLog() {
    $('modes').scrollIntoView({ block: 'start' })
  }
  function connectToBoard() {
    if (receiver.reader) scrollLog()
    else connect()
  }
  function resetPermission() {
    $('oneLine').checked = false
    const real = $('target').value === 'usb'
    const writable = !!receiver.port?.writable
    $('allowWrite').hidden = !real || !writable
    $('connectHere').hidden = !real || !!receiver.reader
    $('writeLine').textContent = real ? '发送这一行到开发板' : '发送给模拟板'
    $('writeLine').disabled = real
    $('targetNote').textContent = !real
      ? '模拟板只在当前网页里回答，任何内容都不会写入串口。'
      : !receiver.reader
        ? '先在上方连接自己的实验板。每次连接后要重新选择发送对象。'
        : !writable
          ? '这个端口没有可写通道。'
          : '每次点击只发一行。板子是否响应，要看上方接收窗口。'
    $('response').textContent = real ? '实物练习 · 未发送' : '模拟板 · 等你发第一行'
  }
  function show(key, scroll = true) {
    if (!Object.hasOwn(tools, key)) key = null
    if (key !== 'terminal' || active !== key) $('target').value = 'demo'
    active = key
    $('bench').hidden = !key
    for (const tab of tabs) tab.setAttribute('aria-expanded', tab.dataset.tool === key)
    resetPermission()
    if (key) {
      const [title, ch, section] = tools[key]
      $('benchTitle').textContent = title
      $('benchLesson').textContent = '第 ' + ch + '.' + section + ' 节 ↗'
      $('benchLesson').href = 'https://bichonworks.2winter.com/ch' + ch + '#ch' + ch + '-' + section
      $('capture').hidden = key !== 'sample'
      $('logCheck').hidden = !Object.hasOwn(checks, key)
      $('dialogue').hidden = key !== 'terminal'
      if (key === 'sample') {
        refreshCapture(receiver)
      } else if (key === 'scan' || key === 'pointer') openCheck(key)
      if (scroll) {
        $('benchTitle').focus({ preventScroll: true })
        $('bench').scrollIntoView({ block: 'start' })
      }
    }
    trackURL(key)
  }
  for (const tab of tabs) tab.onclick = () => show(tab.dataset.tool)
  $('foldBench').onclick = () => {
    show(null)
    $('toolNav').scrollIntoView({ block: 'center' })
  }
  $('readWindow').onclick = () => {
    const input = $('trialLines')
    input.value = view().map(plain).join('\n') + (view().length ? '\n' : '')
    input.oninput()
    checkLog(active)
  }
  $('takeFive').onclick = () => {
    $('batch').value = view().slice(-5).join('\n') + '\n'
    help.paste = '已取出当前窗口最后五行。核对来源和卡片位置，确认后再采集。'
    refreshCapture(receiver)
  }
  $('batch').oninput = () => {
    help.paste = ''
    refreshCapture(receiver)
  }
  $('dataSource').onchange = () => refreshCapture(receiver)
  $('takeReading').onclick = () => {
    const source = $('dataSource').value,
      book = current(),
      index = groups().length
    if (index >= 3 || book.pending) return
    help[source] = ''
    if (source === 'usb') {
      if (!receiver.reader) return connectToBoard()
      if (frozen()) {
        help.usb = '上方日志已冻结。请先点「继续显示」，再采集新的五行。'
      } else {
        book.start('真机')
        waitTimer = setTimeout(() => {
          if (book.pending) {
            help.usb = '尚未收到五条完整记录。请检查波特率和换行。可以下载这部分记录，再取消本组。'
            refreshCapture(receiver)
          }
        }, 8000)
      }
    } else {
      const lines =
        source === 'demo'
          ? demoMeasurements[index]
          : $('batch').value.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n')
      if (lines.length !== 5 || lines.some((s) => s.length > 1024) || !lines.join('').trim())
        help.paste = '需要连续五行，每行最多 1024 个字符。请保留中间的空行。'
      else {
        book.start(names[source])
        for (const line of lines) book.add(line)
        if (source === 'paste') $('batch').value = ''
      }
    }
    refreshCapture(receiver)
  }
  $('undoGroup').onclick = () => {
    if (!confirm('只撤回当前来源最后一组记录。确定继续吗？')) return
    clearTimeout(waitTimer)
    current().undo()
    help[$('dataSource').value] = ''
    refreshCapture(receiver)
  }
  $('saveGroups').onclick = () => {
    const a = document.createElement('a')
    a.download = 'esp32-white-card-' + $('dataSource').value + '.json'
    a.href = URL.createObjectURL(new Blob([current().report()], { type: 'application/json' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2500)
  }
  $('target').onchange = $('command').oninput = $('ending').onchange = resetPermission
  $('connectHere').onclick = connectToBoard
  $('backToLog').onclick = scrollLog
  $('oneLine').onchange = () => {
    $('writeLine').disabled = !$('oneLine').checked || !receiver.port?.writable || !!receiver.writer
  }
  document.querySelectorAll('[data-command]').forEach(
    (b) =>
      (b.onclick = () => {
        $('command').value = b.dataset.command
        resetPermission()
      }),
  )
  $('writeLine').onclick = async () => {
    const command = $('command').value,
      ending = $('ending').value
    const real = $('target').value === 'usb'
    try {
      encodeLine(command, ending)
    } catch {
      resetPermission()
      $('response').textContent = '请填 1～64 个可打印的 ASCII 字符，不要只填空格。'
      return
    }
    if (!real) {
      const response =
        command === 'PING'
          ? 'PONG'
          : command.startsWith('ECHO ') && command.length > 5
            ? command.slice(5)
            : 'TRY PING or ECHO 42'
      $('response').textContent =
        '模拟板收到　' + command + ' 〔' + ending.toUpperCase() + '〕\n模拟板回答　' + response
      return
    }
    const consent = $('oneLine').checked,
      session = serialSession
    resetPermission()
    if (!consent || !receiver.reader || mode() !== 'usb') return
    $('response').textContent = '正在写入串口…'
    $('oneLine').disabled = true
    try {
      const n = await receiver.sendLine(command, ending, consent)
      if (session === serialSession && $('target').value === 'usb')
        $('response').textContent = '已向串口写入 ' + n + ' 字节（含行尾）。请到上方核对回答。'
    } catch {
      if (session === serialSession && $('target').value === 'usb')
        $('response').textContent = '这行未确认写完。先查看设备的状态，不要重复发送。'
    } finally {
      $('oneLine').disabled = false
    }
  }
  setupRounds(current)
  $('target').value = 'demo'
  $('dataSource').value = 'demo'
  resetPermission()
  return {
    show,
    load() {
      const key = new URLSearchParams(location.search).get('tool')
      if (Object.hasOwn(tools, key)) requestAnimationFrame(() => show(key))
      else show(null, false)
    },
    record(line) {
      if (!books.usb.pending || books.usb.pending.interrupted) return
      books.usb.add(line)
      if (!books.usb.pending) {
        clearTimeout(waitTimer)
        help.usb = ''
      }
      refreshCapture(receiver)
    },
    connection() {
      serialSession++
      $('oneLine').disabled = false
      $('target').value = 'demo'
      resetPermission()
      if (!receiver.reader && books.usb.pending) {
        books.usb.interrupt()
        clearTimeout(waitTimer)
        help.usb = '接收已停止。这一组没有收满五行，不参与统计。可以先下载已有内容，再取消本组。'
      }
      if (active === 'sample') refreshCapture(receiver)
    },
  }
}
