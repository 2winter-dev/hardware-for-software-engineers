import { sectorMap } from './sector-map.mjs'
import { scanChanges, summarize, inspectBackup, digest } from './flash-model.mjs'
import { $ } from './common.mjs'
import { example, hex, describe, inspectBoard, parseDeviceTable } from './partitions.mjs'

const colors = ['#d29745', '#c76c56', '#147669', '#509a91', '#6089bb', '#987ab7']
const supported = window.isSecureContext && !!navigator.serial?.requestPort
const size = (n) =>
  n % 1048576 === 0 ? n / 1048576 + ' MiB' : n % 1024 === 0 ? n / 1024 + ' KiB' : n + ' B'
let current,
  controller,
  importTicket = 0
const message = (text = '') => {
  $('error').textContent = text
  $('error').hidden = !text
}
function display(result, origin) {
  if (current?.image && current.image !== result.image) current.image.fill(0)
  current = result
  clearMap()
  $('checks').hidden = !result.image
  $('expectedHash').value = $('second').value = $('file').value = ''
  $('sha').textContent = result.sha256 || ''
  $('hashResult').textContent = $('diff').textContent = ''
  $('compare').disabled = false
  const { rows, capacity, model, image, bytes } = result
  const max = capacity || rows.at(-1).offset + rows.at(-1).size
  $('model').textContent = model
  $('origin').textContent = origin
  $('meta').textContent =
    (capacity ? '闪存容量 ' + size(capacity) : '只显示分区覆盖范围') +
    ' · ' +
    rows.length +
    ' 个分区 · ' +
    (bytes
      ? result.verified
        ? '分区表校验通过'
        : '未附校验和，仅读取布局'
      : '示意布局，未连接设备')
  $('end').textContent = hex(max) + ' · ' + size(max)
  const items = [],
    blocks = []
  const select = (index) => {
    const r = rows[index]
    items.forEach((button, i) => {
      button.setAttribute('aria-pressed', i === index)
      blocks[i].setAttribute('opacity', i === index ? '1' : '.52')
    })
    $('type').textContent = r.type === 0 ? '应用分区' : r.type === 1 ? '数据分区' : '其他分区'
    $('label').textContent = r.name + ' · ' + size(r.size)
    $('purpose').textContent = describe(r)
    $('range').textContent = hex(r.offset) + ' ～ ' + hex(r.offset + r.size - 1) + '（含末字节）'
  }
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('width', '100%')
  svg.setAttribute('height', '50')
  svg.setAttribute('aria-hidden', 'true')
  rows.forEach((r, i) => {
    const b = document.createElement('button')
    const color = colors[i % colors.length]
    b.className = 'fields'
    for (const value of [r.name, hex(r.offset), size(r.size)]) {
      const span = document.createElement('span')
      span.textContent = value
      b.append(span)
    }
    const marker = document.createElementNS(ns, 'svg')
    marker.setAttribute('viewBox', '0 0 12 12')
    const dot = document.createElementNS(ns, 'circle')
    for (const [k, v] of Object.entries({ cx: 6, cy: 6, r: 5, fill: color, stroke: 'none' }))
      dot.setAttribute(k, v)
    marker.append(dot)
    b.firstChild.prepend(marker)
    const block = document.createElementNS(ns, 'rect')
    block.setAttribute('x', (r.offset * 100) / max + '%')
    block.setAttribute('width', (r.size * 100) / max + '%')
    block.setAttribute('height', '50')
    block.setAttribute('fill', color)
    block.onclick = b.onclick = () => select(i)
    svg.append(block)
    items.push(b)
    blocks.push(block)
  })
  $('strip').replaceChildren(svg)
  $('parts').replaceChildren(...items)
  $('downloads').hidden = !bytes
  $('imageFile').hidden = !image || !!result.imported
  select(
    Math.max(
      0,
      rows.findIndex((r) => r.type === 0),
    ),
  )
}
const sample = () => {
  // Clearing or leaving the page invalidates a pending file read or digest.
  importTicket++
  $('prepare').hidden = true
  $('backup').checked = $('agree').checked = false
  $('privacy').hidden = $('open').disabled = true
  if (!controller) setBusy(false)
  message()
  display({ model: '经典 ESP32', capacity: 4194304, rows: example }, '教学示例')
}
// Keep a completed read alive until a replacement is actually available.
// A download request alone doesn't prove that a file was saved to disk.
const localOnly = () => !!current?.image && !current.imported
const mayReplace = () =>
  !localOnly() ||
  confirm('请确认完整备份已保存到电脑，或决定放弃这份备份。继续后，新的结果将替换当前备份。')
window.addEventListener('beforeunload', (e) => {
  if (!localOnly()) return
  e.preventDefault()
  e.returnValue = true
})
$('sample').onclick = () => {
  if (mayReplace()) sample()
}
sample()
const errors = {
  size: '请选择 .partitions.bin 文件，长度应为 3072 或 4096 字节。',
  table: '没有找到完整的标准分区表。请检查文件类型，或确认开发板使用默认布局。',
  checksum: '分区表校验失败，不能用这份数据判断布局。',
  bounds: '分区重叠、越界或地址不符合本实验的要求。',
  alignment: '本实验只支持起点按 64 KiB 对齐、容量为 4 KiB 整数倍的应用分区。',
  protected: '芯片启用了受保护的下载模式，已停止读取。',
  unsupported: '这个实验目前只支持经典 ESP32，已停止读取。',
  unverified: '表中没有校验和，已停止整片备份。',
  capacity: '没有认出闪存容量。此版支持 1、2、4、8 或 16 MiB 的经典 ESP32。',
  stub: '未能启动临时读取程序。',
  short: '读到的数据不完整，未生成备份。',
  changed: '备份与先前读取的分区表不一致，未生成备份。',
}
$('importFile').onclick = () => {
  $('file').value = ''
  $('file').click()
}
$('file').onchange = async () => {
  const f = $('file').files[0]
  if (!f || controller || !mayReplace()) return
  const ticket = ++importTicket
  $('file').value = ''
  $('prepare').hidden = true
  setBusy(true)
  message()
  let pending
  try {
    if (f.size >= 1048576) {
      if (![1, 2, 4, 8, 16].includes(f.size / 1048576)) throw Error('capacity')
      pending = new Uint8Array(await f.arrayBuffer())
      if (ticket !== importTicket) return
      const data = await inspectBackup(pending)
      if (ticket !== importTicket) return
      display({ ...data, model: '本地镜像', imported: true }, '来自文件')
      pending = null
      $('checks').scrollIntoView({ block: 'nearest' })
      return
    }
    if (![3072, 4096].includes(f.size)) throw Error('size')
    const bytes = new Uint8Array(await f.arrayBuffer())
    if (ticket !== importTicket) return
    display({ ...parseDeviceTable(bytes), model: '本地分区表', bytes }, '来自文件')
  } catch (e) {
    if (ticket === importTicket)
      message((errors[e.message] || '文件读取失败。') + ' 下方仍是上一次的布局。')
  } finally {
    pending?.fill(0)
    if (ticket === importTicket) setBusy(false)
  }
}
$('instructions').hidden = !supported
$('unsupported').hidden = !!supported
document.querySelector('.copyUrl').onclick = async (e) => {
  const btn = e.currentTarget
  try {
    await navigator.clipboard.writeText(location.href)
    btn.textContent = '已复制'
  } catch {
    btn.textContent = location.href
  }
}
$('read').onclick = () => {
  $('prepare').hidden = !$('prepare').hidden
  $('backup').checked = $('agree').checked = false
  $('privacy').hidden = $('open').disabled = true
  if (!$('prepare').hidden) $('prepare').scrollIntoView({ block: 'nearest' })
}
function setBusy(busy) {
  for (const id of [
    'read',
    'importFile',
    'sample',
    'backup',
    'agree',
    'tableFile',
    'imageFile',
    'forget',
  ])
    $(id).disabled = busy
  $('open').disabled = busy || !$('agree').checked
}
$('backup').onchange = () => {
  $('privacy').hidden = !$('backup').checked
  $('agree').checked = false
  $('open').disabled = true
}
$('agree').onchange = () => {
  $('open').disabled = !$('agree').checked
}
function progress(s, fraction) {
  $('task').textContent = s + (fraction != null ? ' · ' + Math.floor(fraction * 100) + '%' : '')
  if (fraction != null) $('progress').value = fraction
  else $('progress').removeAttribute('value')
}
$('stop').onclick = () => {
  controller?.abort()
  $('stop').disabled = true
  progress('正在结束当前操作并释放串口…')
}
window.addEventListener('pagehide', () => {
  controller?.abort()
  sample()
})
$('open').onclick = async () => {
  if (!supported || !$('agree').checked || controller) return
  const backup = $('backup').checked
  if (!mayReplace()) return
  controller = new AbortController()
  const signal = controller.signal
  message()
  setBusy(true)
  $('prepare').hidden = true
  $('progressBox').hidden = false
  $('stop').disabled = false
  progress('请在浏览器的设备列表里选择串口')
  let pending
  try {
    const port = await navigator.serial.requestPort()
    signal.throwIfAborted()
    const tool = await import('./vendor/esptool-0.8.3.mjs')
    const result = await inspectBoard(port, tool, { backup, signal, progress })
    pending = result.image
    signal.throwIfAborted()
    if (result.image) result.sha256 = await digest(result.image)
    signal.throwIfAborted()
    display(result, '来自开发板 · 已断开')
    pending = null
    if (backup) $('downloads').scrollIntoView({ block: 'nearest' })
  } catch (e) {
    message(
      (e.name === 'NotFoundError'
        ? '已取消选择。'
        : signal.aborted
          ? '已取消读取。'
          : errors[e.message] ||
            '读取失败。检查 USB 数据线和串口占用情况，必要时按 EN 恢复运行。') +
        ' 下方仍是上一次的布局。',
    )
    $('prepare').hidden = false
  } finally {
    pending?.fill(0)
    controller = null
    $('progressBox').hidden = true
    $('agree').checked = $('backup').checked = false
    $('privacy').hidden = true
    setBusy(false)
  }
}
function save(bytes, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }))
  a.download = 'esp32-' + Date.now() + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
$('tableFile').onclick = () => save(current.bytes, '.partitions.bin')
$('imageFile').onclick = () => save(current.image, '.full-backup.bin')

$('forget').onclick = () => {
  if (mayReplace()) sample()
}
$('receipt').onclick = () => {
  const { capacity, sha256 } = current
  save(
    new TextEncoder().encode(
      '比熊工坊 · 闪存备份核对记录\n' + capacity + ' bytes\nSHA-256\n' + sha256 + '\n',
    ),
    '.sha256.txt',
  )
}
$('expectedHash').oninput = () => {
  const entry = $('expectedHash').value.trim().toLowerCase()
  $('hashResult').textContent = !entry
    ? ''
    : !/^[0-9a-f]{64}$/.test(entry)
      ? '请输入完整的 64 位摘要。'
      : entry === current.sha256
        ? '摘要一致。'
        : '摘要不同。请先核对是否选对了备份。'
}
function clearMap() {
  $('backupMap').hidden = true
  $('backupMap').replaceChildren()
}
$('compare').onclick = () => {
  $('second').value = ''
  $('second').click()
}
$('second').onchange = async () => {
  const f = $('second').files[0],
    first = current
  if (!f || !first.image) return
  clearMap()
  $('compare').disabled = true
  $('diff').textContent = '正在本地比较…'
  let bytes
  try {
    if (f.size !== first.capacity) throw Error('capacity')
    bytes = new Uint8Array(await f.arrayBuffer())
    if (first !== current) return
    const second = await inspectBackup(bytes)
    if (first !== current) return
    const scan = scanChanges(first.image, second.image)
    const changes = summarize(scan)
    const stable = first.bytes.every((b, i) => b === second.bytes[i])
    sectorMap(
      $('backupMap'),
      scan,
      '两份备份 · 以第一份的地址为准',
      stable
        ? '一格变色，只说明里面至少有一个字节不同。点开看看具体差了多少。'
        : '分区表所在扇区有变化。两份备份的同一地址可能有不同用途，请先分别打开核对布局。',
    )
    $('backupMap').hidden = false
    $('diff').textContent = !changes.length
      ? '两份文件逐字节相同。'
      : (stable ? '分区表所在扇区相同。' : '分区表所在扇区有变化。') +
        '按第一份备份的位置统计，以下区域有变化（单位为扇区）。' +
        changes.map(([name, n]) => name + ' × ' + n).join('，') +
        '。'
  } catch (e) {
    if (first === current)
      $('diff').textContent =
        e.message === 'capacity'
          ? '容量不同，不能按同一块闪存对比。'
          : '第二份备份的结构或分区表校验未通过。'
  } finally {
    bytes?.fill(0)
    if (first === current) {
      $('compare').disabled = false
      $('second').value = ''
    }
  }
}
