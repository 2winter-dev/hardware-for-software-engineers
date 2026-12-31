import { $ } from './common.mjs'
import { hex } from './partitions.mjs'
import { ImageError } from './image-info.mjs'
import { demoBackup, matchBackup, validBackupSize } from './backup-match.mjs'

let target = null
let revision = 0
const choices = [...document.querySelectorAll('[data-backup]')]
const fmt = (n) => n.toLocaleString('zh-CN')
const tag = (name, value) => {
  const node = document.createElement(name)
  node.textContent = value
  return node
}

function reset() {
  revision++
  $('matchFile').value = ''
  $('matchList').replaceChildren()
  $('matchSummary').textContent = $('matchAdvice').textContent = ''
  $('matchResult').hidden = $('discardMatch').hidden = true
  $('matchMessage').classList.remove('error')
  $('matchMessage').textContent = ''
  $('pickBackup').disabled = false
}

export function forgetMatch() {
  reset()
  if (target?.local) target.bytes.fill(0)
  target = null
  $('matchTarget').textContent = $('matchSource').textContent = ''
  $('matchPanel').hidden = $('jumpMatch').hidden = true
}

function rowView(row, length) {
  const box = document.createElement('li')
  box.className = row.status
  const location = document.createElement('div')
  location.append(tag('strong', row.name), tag('code', hex(row.offset)))
  const verdict = document.createElement('div')
  if (row.status === 'small') {
    verdict.append(
      tag('strong', '装不下，未比较'),
      tag('p', '分区只有 ' + fmt(row.size) + ' 字节。'),
    )
  } else {
    const line = row.status === 'same' ? '逐字节相同' : fmt(row.count) + ' 个字节不同'
    const detail =
      row.status === 'same'
        ? '已比较 ' + hex(row.offset) + ' ～ ' + hex(row.offset + length - 1) + '。'
        : '首处差异在 ' + hex(row.offset + row.first) + '，距分区起点 ' + fmt(row.first) + ' 字节。'
    verdict.append(tag('strong', line), tag('p', detail))
  }
  const meter = document.createElement('div')
  meter.className = 'region'
  const fill = document.createElement('span')
  // A native progress element encodes the space examined, not similarity.
  const bar = document.createElement('progress')
  bar.max = row.size
  bar.value = row.status === 'small' ? 0 : length
  bar.setAttribute('aria-label', row.name + ' 已比较字节数')
  fill.textContent = fmt(row.size / 1024) + ' KiB'
  meter.append(bar, fill)
  box.append(location, meter, verdict)
  return box
}

function compare(image) {
  try {
    const { rows, length, matches } = matchBackup(target.bytes, image)
    $('matchList').replaceChildren(...rows.map((row) => rowView(row, length)))
    const skipped = rows.every((row) => row.status === 'small')
    $('matchSummary').textContent = skipped
      ? '所有应用分区都装不下这份文件，未比较内容。'
      : matches
        ? '在 ' + matches + ' 个应用分区找到了相同的内容。'
        : '没有找到完全相同的内容。'
    $('matchAdvice').textContent = skipped
      ? '请核对应用文件和备份是否来自同一块板、同一种分区方案。'
      : matches > 1
        ? '同一份应用可以放在多个位置。光凭这份备份，不能判断当时运行的是哪一份。'
        : matches === 1
          ? '只能确认备份里有这份应用。要判断现在运行的是哪一版，还需要对应时间、端口和程序的输出。'
          : '先核对文件来源和备份日期。重新编译、选择了其他版本或不同的存储格式，都可能导致差异。差异数量不能用来判断程序是否损坏。'
    $('matchResult').hidden = false
    $('discardMatch').hidden = !target.local
  } finally {
    // Do not keep the backup in the model, DOM, storage or downloads.
    image.fill(0)
  }
}

function scenario(mode) {
  reset()
  for (const choice of choices) choice.setAttribute('aria-pressed', choice.dataset.backup === mode)
  compare(demoBackup(target.pkg, target.other, mode))
}

export function setMatch(bytes, name, pkg, other) {
  target = { bytes, pkg, other, local: !pkg }
  $('jumpMatch').hidden = $('matchPanel').hidden = false
  $('matchSource').textContent = pkg ? '模拟备份 · 4 MiB' : '本地文件 · 不连接设备'
  $('matchTarget').textContent = '要找的应用是 ' + name + '，共 ' + fmt(bytes.length) + ' 字节。'
  $('matchDemo').hidden = !pkg
  $('matchReal').hidden = !!pkg
  if (pkg) scenario('second')
}
for (const choice of choices) choice.onclick = () => scenario(choice.dataset.backup)
$('jumpMatch').onclick = () => $('matchPanel').scrollIntoView({ block: 'start' })
$('pickBackup').onclick = () => $('matchFile').click()
$('discardMatch').onclick = reset
$('matchFile').onchange = async () => {
  const file = $('matchFile').files[0]
  if (!file || !target?.local) return
  reset()
  const ticket = revision
  $('pickBackup').disabled = true
  $('matchMessage').textContent = '正在本地核对…'
  try {
    if (!validBackupSize(file.size))
      throw new ImageError('请选择 1、2、4、8 或 16 MiB 的整片备份。')
    const image = new Uint8Array(await file.arrayBuffer())
    if (ticket !== revision) {
      image.fill(0)
      return
    }
    compare(image)
    $('matchMessage').textContent = '已比较 ' + file.name + '，按备份里的分区表定位。'
  } catch (e) {
    if (ticket !== revision) return
    $('matchMessage').classList.add('error')
    $('matchMessage').textContent =
      e instanceof ImageError ? e.message : '没能读取备份，请检查文件和格式。'
  } finally {
    if (ticket === revision) $('pickBackup').disabled = false
  }
}
