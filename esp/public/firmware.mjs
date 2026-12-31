import { sectorMap } from './sector-map.mjs'
import { $ } from './common.mjs'
import { lessons } from './lessons.mjs'
import { hex } from './partitions.mjs'
import { run } from './lessons/build.mjs'
import {
  inspectBackup,
  plannedImage,
  scanChanges,
  sameLayout,
  steps,
  compareParts,
  checkBundle,
  capacity,
  displaySize,
  roles,
  titles,
  rounded,
  digest,
} from './flash-model.mjs'

const intro = {
  11: [
    '第一盏灯',
    '程序在 IO18 上交替输出高低电平，每秒打印一次计数。',
    '先只接 USB。按第 11 章用 Arduino IDE 打开源码、核对板型和端口。用自己的练习板上传后，关闭 IDE 的串口监视器，再看 cycle= 是否连续。',
  ],
  13: [
    '白卡测距',
    'VL53L0X 通过 I²C 送来距离读数，程序会分别报告越界和通信错误。',
    '先按第 13 章核对测距模块，断电接好线。安装 Pololu 的 VL53L0X 1.3.1 库。上传后把白卡从 150 mm 移到 300 mm，比较两组读数。',
  ],
  18: [
    '心跳验收',
    '每隔约 500 毫秒打印一次 hb-v1、序号和板上时间。',
    '只接 USB。按第 18 章核对版本、编译并上传后，收集 10 行 HB 消息。看看九段间隔是否都在 475～525 毫秒之间。',
  ],
}
const tabs = [...document.querySelectorAll('[data-ch]')]
const link = 'https://github.com/2winter-dev/hardware-for-software-engineers/actions/runs/' + run
$('build').href = link
let comparison = 0,
  pkg,
  original,
  backup,
  current,
  stage = 0,
  sequence = 0
const boxes = () => Array.from($('partsPlan').children)
function show(state, advice, warn = false) {
  $('state').textContent = state
  $('advice').textContent = advice
  $('verdict').classList.toggle('issue', warn)
}
function mark(i, text, kind = '') {
  const box = boxes()[i]
  box.lastChild.textContent = text
  box.className = kind
}
function draw() {
  const hashes = document.createDocumentFragment()
  $('partsPlan').replaceChildren(
    ...pkg.parts.map((part, i) => {
      const block = document.createElement('li')
      const h = document.createElement('b'),
        a = document.createElement('code'),
        status = document.createElement('span')
      h.textContent = roles[i]
      a.textContent = hex(part.address)
      status.textContent = '待写入'
      block.append(h, a, status)
      const note = document.createElement('p'),
        hash = document.createElement('code')
      note.textContent =
        part.file +
        ' · ' +
        part.size +
        ' 字节 · 擦除 ' +
        hex(part.address) +
        ' 到 ' +
        hex(part.address + rounded(part.size) - 1) +
        '。' +
        titles[i]
      hash.textContent = part.sha256
      hashes.append(note, hash)
      return block
    }),
  )
  $('hashes').replaceChildren(hashes)
}
function hideResult() {
  $('resultMap').hidden = true
  $('firmwareMap').replaceChildren()
}
function showMap(planned) {
  const baseline = planned ? plannedImage(pkg, backup) : backup
  const scan = scanChanges(baseline, current)
  $('againstPlan').setAttribute('aria-pressed', planned)
  $('againstOld').setAttribute('aria-pressed', !planned)
  const tip = planned
    ? scan.total
      ? '这是读回结果和完整写入后的差异。先找第一处，再看它落在哪个分区。'
      : '读回的内容符合预期。再对照烧录前的备份，看看换程序改动了多少字节。'
    : '这里比较的是新旧两份内容。换了程序，出现差异很正常。想知道有没有写错，请对照预期结果。'
  sectorMap(
    $('firmwareMap'),
    scan,
    planned ? '完整写入的预期结果 ↔ 模拟读回' : '烧录前的备份 ↔ 模拟读回',
    tip,
  )
  $('resultMap').hidden = false
}
$('againstPlan').onclick = () => showMap(true)
$('againstOld').onclick = () => showMap(false)
function ready() {
  hideResult()
  sequence++
  $('sum').textContent = '当前模拟板里装的是「' + intro[pkg.chapter === 18 ? 11 : 18][0] + '」'
  stage = 0
  current = new Uint8Array(original)
  backup = null
  $('run').disabled = $('fault').disabled = false
  $('restore').disabled = true
  draw()
  const requested = new URLSearchParams(location.search).get('fault')
  $('fault').value = ['none', 'corrupt'].includes(requested) ? requested : 'disconnect'
  show(
    '先备份，再写入',
    '点「模拟烧录」，观察四段的写入顺序。读回后，在下方的闪存图上找找哪里有变化。',
  )
}
const loadPackage = async (ch) =>
  checkBundle((await import('./lessons/ch' + ch + '.mjs')).default, ch)
async function load() {
  comparison++
  const ticket = ++sequence
  const ch = Number(location.hash.slice(1))
  const chapter = [11, 13, 18].includes(ch) ? ch : 11
  const lesson = lessons.find((l) => l.id === chapter)
  const oldChapter = chapter === 18 ? 11 : 18
  tabs.forEach((b) => b.setAttribute('aria-pressed', +b.dataset.ch === chapter))
  $('chapter').href = 'https://bichonworks.2winter.com/' + lesson.link
  $('inspect').href = 'inspect.html#' + chapter
  $('monitor').href = './#' + chapter + '-usb'
  $('compareLesson').open = false
  $('report').textContent = $('local').value = ''
  $('compareFile').disabled = false
  $('load').textContent = '正在核对随书固件…'
  $('load').hidden = false
  $('lab').hidden = true
  try {
    const [next, old] = await Promise.all([loadPackage(chapter), loadPackage(oldChapter)])
    if (ticket !== sequence) return
    pkg = next
    original = new Uint8Array(capacity).fill(255)
    for (const p of old.parts) original.set(p.bytes, p.address)
    $('title').textContent = intro[chapter][0]
    $('desc').textContent = intro[chapter][1]
    $('try').textContent = intro[chapter][2]
    $('size').textContent = '应用大小 ' + displaySize(pkg.parts[3].size)
    $('fault').value = 'disconnect'
    $('bytes').open = false
    $('load').hidden = true
    $('lab').hidden = false
    ready()
  } catch {
    if (ticket === sequence)
      $('load').textContent = '固件没有加载完整或校验未通过，已停止。请刷新页面重试。'
  }
}
tabs.forEach(
  (b) =>
    (b.onclick = () => {
      location.hash = b.dataset.ch
    }),
)
window.addEventListener('hashchange', load)
$('source').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([pkg.source], { type: 'text/plain;charset=utf-8' }))
  a.download = pkg.name + '.ino'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
$('restart').onclick = ready
$('fault').onchange = () => {
  const fault = $('fault').value
  if (!stage)
    show(
      '先猜一猜',
      fault === 'none'
        ? '写入过程中，哪些区域会被擦除？展开下方的地址表看看。'
        : fault === 'corrupt'
          ? '所有文件都传完了，能证明写进去的内容正确吗？'
          : '如果前面三段都写完了，最后一段只写了一半，读回时能发现吗？',
    )
}
const wait = () =>
  new Promise((r) =>
    setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 480),
  )
$('run').onclick = async () => {
  if (stage !== 0) return
  stage = 1
  const ticket = sequence,
    fault = $('fault').value
  if (innerWidth < 760) $('partsPlan').scrollIntoView({ block: 'start' })
  $('run').disabled = $('fault').disabled = true
  backup = current.slice()
  const before = await digest(backup)
  if (ticket !== sequence) return
  show('4 MiB 备份已保留', '模拟闪存已复制，原始摘要以 ' + before.slice(0, 12) + ' 开头。')
  await wait()
  if (ticket !== sequence) return
  const it = steps(pkg, current, fault)
  let result
  while (true) {
    const item = it.next()
    if (item.done) {
      result = item.value
      break
    }
    const { index, cut } = item.value
    mark(index, cut ? '仅写入一半' : '写入中', cut ? 'err' : 'working')
    show(roles[index], titles[index])
    await wait()
    if (ticket !== sequence) return
    if (!cut) mark(index, '已写入', 'ok')
  }
  current = result.image
  show('正在逐段读回', '把模拟闪存里的字节再读出来，对照四个文件的 SHA-256。')
  const matches = await compareParts(pkg, current)
  await wait()
  if (ticket !== sequence) return
  matches.forEach((ok, i) => mark(i, ok ? '读回一致' : '读回不符', ok ? 'ok' : 'err'))
  const pass = matches.every(Boolean)
  $('sum').textContent = pass
    ? '模拟板已写入「' + intro[pkg.chapter][0] + '」'
    : '模拟板应用校验失败'
  show(
    pass ? '四段读回一致' : '应用内容不符',
    pass
      ? '本次写入 ' +
          displaySize(result.written) +
          '。读回一致说明内容相符。程序能否启动，还要在真实板子上看日志。'
      : (fault === 'disconnect'
          ? '写到一半就断线了，后半段仍是擦除后的值。'
          : '故意改动了一个字节。传输结束，读回结果却不同。') + ' 点「恢复备份」取回原来的程序。',
    !pass,
  )
  showMap(true)
  stage = 2
  $('restore').disabled = false
}
$('restore').onclick = async () => {
  if (stage !== 2 || !backup) return
  const ticket = sequence
  $('restore').disabled = true
  hideResult()
  current = backup.slice()
  const [a, b] = await Promise.all([digest(original), digest(current)])
  if (ticket !== sequence) return
  if (a !== b || !current.every((byte, i) => byte === original[i])) {
    show('恢复结果不符', '请点「重来」，检查模拟的初始记录。', true)
    return
  }
  ready()
  show(
    '原来的 4 MiB 已恢复',
    '逐字节核对一致，SHA-256 以 ' + b.slice(0, 12) + ' 开头。可以切换烧录情况再试一次。',
  )
}
load()

$('compareFile').onclick = () => {
  $('local').value = ''
  $('local').click()
}
window.addEventListener('pagehide', () => {
  comparison++
  $('local').value = $('report').textContent = ''
  $('compareFile').disabled = false
})
$('local').onchange = async () => {
  const file = $('local').files[0],
    lesson = pkg
  if (!file) return
  const ticket = ++comparison
  let bytes
  $('local').value = ''
  $('compareFile').disabled = true
  $('report').textContent = '正在核对…'
  try {
    if (file.size !== capacity) throw Error('size')
    bytes = new Uint8Array(await file.arrayBuffer())
    if (ticket !== comparison) return
    const snapshot = await inspectBackup(bytes)
    if (ticket !== comparison) return
    if (!sameLayout(snapshot.rows)) throw Error('layout')
    const result = await compareParts(lesson, snapshot.image)
    if (ticket === comparison)
      $('report').textContent =
        '分区布局相同。' +
        result.map((ok, i) => roles[i] + (ok ? '相同' : '不同')).join('，') +
        '。只对比各文件长度以内的内容。编译环境和启动记录的变化也可能让摘要不同。'
  } catch (error) {
    if (ticket === comparison)
      $('report').textContent =
        error.message === 'size'
          ? '这组练习只支持 4 MiB 整片备份。'
          : error.message === 'layout'
            ? '分区布局与随书示例不同，已停止比对。'
            : '未能读取有效的分区表或校验未通过。请核对文件。'
  } finally {
    bytes?.fill(0)
    if (ticket === comparison) {
      $('compareFile').disabled = false
      $('local').value = ''
    }
  }
}
