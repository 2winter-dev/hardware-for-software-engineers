import { $ } from './common.mjs'
import { checkBundle, rounded } from './flash-model.mjs'
import { hex } from './partitions.mjs'
import { setMatch, forgetMatch } from './match-panel.mjs'
import { expectedSlot, setBuild, forgetRun } from './run-panel.mjs'
import { embeddedElf, imageInfo, ImageError, slotsFrom, usage, limit } from './image-info.mjs'

const lessons = [
  [11, '点灯计数'],
  [13, '白卡测距'],
  [18, '心跳验收'],
]
const fmt = (n) => n.toLocaleString('zh-CN')
const node = (tag, text) => {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}
const params = new URLSearchParams(location.search)
let firstPanel =
  params.get('match') === '1' ? 'jumpMatch' : params.get('run') === '1' ? 'jumpRun' : null
let version = 0,
  samples,
  selected = 0,
  segmentIndex = 0,
  app = null,
  slots = [],
  local = false
function clearPair() {
  slots = []
  $('partControls').hidden = true
  $('slot').replaceChildren()
  $('pairedName').textContent = $('room').textContent = ''
  $('room').className = ''
}
function begin(isLocal) {
  forgetMatch()
  forgetRun()
  version++
  local = isLocal
  app = null
  segmentIndex = 0
  clearPair()
  $('chooseTable').disabled = false
  $('trySamples').hidden = local
  $('findings').hidden = $('mistake').hidden = true
  $('busy').hidden = false
  $('busy').textContent = local ? '正在本地检查…' : '正在核对示例…'
  $('appFile').value = $('tableFile').value = ''
  for (const id of [
    'filename',
    'integrity',
    'appHash',
    'entry',
    'segmentRead',
    'locations',
    'segmentBar',
    'segmentKeys',
    'segmentCount',
    'account',
    'mistake',
  ])
    $(id).replaceChildren()
  return version
}
function problem(error) {
  $('busy').hidden = true
  $('mistake').hidden = false
  $('mistake').textContent =
    error instanceof ImageError ? error.message : '文件读取或校验失败，请重新选择或刷新页面。'
}
function showLocations() {
  const { offset, memory } = app.segments[segmentIndex]
  const slot = slots[$('slot').selectedIndex]
  const calculated =
    slot && usage(app.size, slot.size).fits && (local || $('budget').value === '1280')
  const items = [
    ['文件内偏移', hex(offset)],
    ['放到分区后的位置', calculated ? hex(slot.offset + offset) : '未推算'],
    ['运行时的内存地址', hex(memory)],
  ]
  $('locations').replaceChildren(
    ...items.map(([label, value]) => {
      const cell = document.createElement('div')
      cell.append(node('span', label), node('code', value))
      return cell
    }),
  )
  $('locations').append(
    node(
      'p',
      calculated
        ? '假设从 ' +
            slot.name +
            ' 的起点放入应用，这一段数据会从 ' +
            hex(slot.offset) +
            ' + ' +
            hex(offset) +
            ' = ' +
            hex(slot.offset + offset) +
            ' 开始。这里不判断当前启动的是哪份程序。'
        : '选定有足够空间的实际分区后，才能按起点推算这段数据在闪存里的位置。',
    ),
  )
}
function drawRoom() {
  showLocations()

  const box = $('room')
  if (!slots.length) {
    expectedSlot(null)
    box.className = 'neutral'
    box.textContent =
      '应用文件共 ' + fmt(app.size) + ' 字节。还没有配对分区表，暂时不知道空间够不够。'
    return
  }
  const slot = slots[$('slot').selectedIndex]
  const hypothetical = !local && $('budget').value !== '1280'
  const space = hypothetical ? Number($('budget').value) * 1024 : slot.size
  const { used, padding, spare, fits } = usage(app.size, space)
  expectedSlot(fits && !hypothetical ? slot : null)
  box.className = fits ? 'enough' : 'issue'
  const name = hypothetical ? '假设的 ' + $('budget').value + ' KiB 空间' : slot.name + ' 分区'
  const verdict = fits
    ? '按扇区算，' + name + '还剩 ' + fmt(spare) + ' 字节。'
    : name + '还差 ' + fmt(-spare) + ' 字节。'
  box.replaceChildren(
    node('strong', verdict),
    node(
      'p',
      '文件 ' +
        fmt(app.size) +
        ' 字节，占 ' +
        used / 4096 +
        ' 个扇区。最后一个扇区还有 ' +
        fmt(padding) +
        ' 字节没用满。' +
        fmt(space) +
        ' − ' +
        fmt(used) +
        ' = ' +
        fmt(spare) +
        ' 字节。',
    ),
    node(
      'p',
      fits
        ? '这里只核对空间。请另行核对实际板型、闪存容量和启动配置。'
        : '先核对所选分区方案和编译目标。不要截短文件来凑大小。',
    ),
  )
}
function pair(rows, name) {
  slots = rows
  $('slot').replaceChildren(
    ...slots.map(
      (r, i) => new Option(r.name + ' · ' + hex(r.offset) + ' · ' + r.size / 1024 + ' KiB', i),
    ),
  )
  $('pairedName').textContent = name
  $('partControls').hidden = !local && $('budget').value !== '1280'
  drawRoom()
}
$('slot').onchange = drawRoom

function drawSegments(info) {
  const segments = info.segments
  $('segmentCount').textContent = segments.length + ' 个数据段'
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 1000 32')
  svg.setAttribute('preserveAspectRatio', 'none')
  svg.setAttribute('aria-hidden', 'true')
  const dataSize = segments.reduce((s, v) => s + v.size, 0)
  let left = 0
  const keys = segments.map(({ size }, i) => {
    const key = node('button', '第 ' + (i + 1) + ' 段')
    const rect = document.createElementNS(ns, 'rect')
    for (const [attr, value] of Object.entries({
      x: (left * 1000) / dataSize,
      width: (size * 1000) / dataSize,
      y: 0,
      height: 32,
      fill: ['#16766c', '#be672f', '#5a83b6', '#8772ad', '#c99135', '#6c958a'][i % 6],
      stroke: 'none',
    }))
      rect.setAttribute(attr, value)
    svg.append(rect)
    left += size
    rect.onclick = key.onclick = () => select(i)
    return key
  })
  function select(index) {
    keys.forEach((btn, i) => {
      btn.setAttribute('aria-pressed', i === index)
      svg.children[i].setAttribute('opacity', i === index ? '1' : '.4')
    })
    segmentIndex = index
    showLocations()
    const { size, memory, offset } = segments[index]
    $('segmentRead').replaceChildren(
      node('strong', '第 ' + (index + 1) + ' 段 · ' + fmt(size) + ' 字节'),
      node(
        'p',
        '从文件开头跳过 ' +
          fmt(offset) +
          ' 字节（' +
          hex(offset) +
          '），就到这段数据。' +
          (index === 0 ? '前面是 24 字节镜像头和 8 字节段说明。' : ''),
      ),
      node(
        'p',
        '段说明里的内存地址为 ' +
          hex(memory) +
          '。它是程序运行时使用的地址，不能把它填进烧录工具当闪存偏移。',
      ),
    )
  }
  $('segmentBar').replaceChildren(svg)
  $('segmentKeys').replaceChildren(...keys)
  select(0)
  $('account').textContent =
    '文件总长 = 24 字节镜像头 + ' +
    segments.length * 8 +
    ' 字节段说明 + ' +
    fmt(dataSize) +
    ' 字节数据 + ' +
    info.footer +
    ' 字节尾部 = ' +
    fmt(info.size) +
    ' 字节。'
}

function show(info, name, bytes) {
  app = info
  setBuild(
    info,
    name,
    local,
    local ? null : embeddedElf(samples[(selected + 1) % samples.length].parts[3].bytes),
  )
  setMatch(
    bytes,
    name,
    local ? null : samples[selected],
    local ? null : samples[(selected + 1) % samples.length],
  )
  if (firstPanel) {
    const button = $(firstPanel)
    firstPanel = null
    requestAnimationFrame(() => {
      if (!button.hidden) button.click()
    })
  }
  $('busy').hidden = $('mistake').hidden = true
  $('findings').hidden = false
  $('filename').textContent = name
  $('sourceLabel').textContent = local ? '本地文件' : '随书编译结果'
  $('integrity').textContent =
    '镜像目标为经典 ' +
    info.chip +
    ' · 数据段校验一致 · ' +
    (info.hashed ? '附带的 SHA-256 摘要一致' : '未附摘要，仅核对了校验字节')
  $('entry').textContent = '程序入口 ' + hex(info.entry) + ' · 文件共 ' + fmt(info.size) + ' 字节'
  $('appHash').textContent = info.sha256
  $('localControls').hidden = !local
  drawSegments(info)
  drawRoom()
}

function bars() {
  const space = Number($('budget').value) * 1024
  $('sampleSizes').replaceChildren(
    ...samples.map((sample, i) => {
      const button = document.createElement('button')
      const bar = document.createElement('progress')
      const used = rounded(sample.parts[3].size)
      button.setAttribute('aria-pressed', i === selected)
      button.classList.toggle('over', used > space)
      bar.max = space
      bar.value = Math.min(used, space)
      const delta = (space - used) / 1024
      button.append(
        node('b', sample.chapter + ' · ' + lessons[i][1]),
        bar,
        node('span', used / 1024 + ' KiB'),
        node('strong', (delta < 0 ? '差 ' : '余 ') + Math.abs(delta) + ' KiB'),
      )
      button.onclick = () => {
        selected = i
        const url = new URL(location.href)
        url.hash = sample.chapter
        history.replaceState(null, '', url)
        $('scenario').value = 'app'
        renderSample()
      }
      return button
    }),
  )
}
async function renderSample() {
  const ticket = begin(false)
  try {
    samples ??= await Promise.all(
      lessons.map(async ([ch]) =>
        checkBundle((await import('./lessons/ch' + ch + '.mjs')).default, ch),
      ),
    )
    if (ticket !== version) return
    const pkg = samples[selected]
    $('sim').href = 'firmware.html#' + pkg.chapter
    bars()
    const kind = $('scenario').value
    const part = pkg.parts[kind === 'boot' ? 0 : kind === 'table' ? 1 : 3]
    const bytes = part.bytes.slice()
    if (kind === 'damage') bytes[64] ^= 1
    const result = await imageInfo(kind === 'cut' ? bytes.subarray(0, bytes.length - 16) : bytes)
    if (ticket !== version) return
    show(result, part.file, bytes)
    pair(slotsFrom(pkg.parts[1].bytes), '切换分区，看看下方的地址会不会变。')
  } catch (e) {
    if (ticket === version) problem(e)
  }
}
function reset() {
  const hash = Number(location.hash.slice(1))
  selected = Math.max(
    0,
    lessons.findIndex(([ch]) => ch === hash),
  )
  const budget = new URLSearchParams(location.search).get('budget')
  $('budget').value = ['288', '256'].includes(budget) ? budget : '1280'
  $('scenario').value = 'app'
  renderSample()
}
$('scenario').onchange = renderSample
$('budget').onchange = () => {
  const url = new URL(location.href)
  url.searchParams.set('budget', $('budget').value)
  history.replaceState(null, '', url)
  renderSample()
}
$('resetLab').onclick = $('clearPair').onclick = reset
let filePanel = null
for (const [id, panel] of [
  ['chooseApp', null],
  ['matchChooseApp', 'matchPanel'],
  ['pickBuild', 'runPanel'],
]) {
  $(id).onclick = () => {
    filePanel = panel
    $('appFile').click()
  }
}
$('chooseTable').onclick = () => $('tableFile').click()
$('appFile').onchange = async () => {
  const file = $('appFile').files[0]
  if (!file) return
  const afterPick = filePanel
  filePanel = null
  const ticket = begin(true)
  try {
    if (!file.size || file.size > limit)
      throw new ImageError('请选择非空、最大 16 MiB 的单独应用镜像。')
    const bytes = new Uint8Array(await file.arrayBuffer())
    const result = await imageInfo(bytes)
    if (ticket === version) {
      show(result, file.name, bytes)
      if (afterPick) $(afterPick).scrollIntoView({ block: 'start' })
    } else bytes.fill(0)
  } catch (e) {
    if (ticket === version) {
      problem(e)
      $('mistake').scrollIntoView({ block: 'nearest' })
    }
  }
}
$('tableFile').onchange = async () => {
  const file = $('tableFile').files[0]
  if (!file || !app || !local) return
  const ticket = ++version
  clearPair()
  drawRoom()
  $('tableFile').value = ''
  $('mistake').hidden = true
  $('chooseTable').disabled = true
  try {
    if (![3072, 4096].includes(file.size))
      throw new ImageError('分区表应为 3072 或 4096 字节。请选 .partitions.bin。')
    const rows = slotsFrom(new Uint8Array(await file.arrayBuffer()))
    if (ticket === version) pair(rows, file.name)
  } catch (e) {
    if (ticket === version) {
      problem(e)
      $('mistake').scrollIntoView({ block: 'nearest' })
    }
  } finally {
    if (ticket === version) $('chooseTable').disabled = false
  }
}
window.addEventListener('hashchange', reset)
window.addEventListener('pagehide', () => begin(false))
window.addEventListener('pageshow', (e) => {
  if (e.persisted) reset()
})
reset()
