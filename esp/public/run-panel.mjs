import { $ } from './common.mjs'
import { Receiver } from './serial.mjs'
import { readReports, compareRun } from './run-report.mjs'
import { hex } from './partitions.mjs'

const receiver = new Receiver()
const choices = [...document.querySelectorAll('[data-run]')]
const supported = window.isSecureContext && !!navigator.serial?.requestPort
let current = null,
  slot = null,
  observation = null
const controls = [
  'chooseApp',
  'pickBuild',
  'resetLab',
  'chooseTable',
  'clearPair',
  'checkRun',
  'clearRun',
  'runInput',
  'prepareRun',
  'runConsent',
  'slot',
]
function lock(busy) {
  for (const id of controls) $(id).disabled = busy
  $('runPort').textContent = busy ? '停止接收' : '选择串口 · 115200'
  $('runPort').disabled = !busy
  if (!busy) $('runConsent').checked = false
}
function groups(container, hash, expected) {
  container.replaceChildren()
  if (!hash) {
    container.textContent = '没有可用的构建摘要'
    return
  }
  hash.match(/.{8}/g).forEach((value, i) => {
    const span = document.createElement('code')
    span.textContent = value
    const different = expected && value !== expected.slice(i * 8, i * 8 + 8)
    if (different) span.className = 'odd'
    container.append(span)
  })
}
function draw() {
  $('received').hidden = true
  $('elfRecord').replaceChildren()
  $('recordSlot').textContent = ''
  $('runConclusion').hidden = true
  $('runConclusion').replaceChildren()
  if (!current) return
  const { info, local, name } = current
  $('runContext').textContent = '当前文件 · ' + name + '。先对照两行摘要，再看分区起点。'
  $('fileSlot').textContent = slot
    ? '所选 ' + slot.name + ' · ' + hex(slot.offset)
    : '暂无可对照的分区'
  $('runSource').textContent = local ? observation?.source || '等待记录' : '模拟记录 · 未连接设备'
  groups($('elfFile'), info.elf)
  if (!observation) return
  const result = compareRun(info.elf, slot, observation.report)
  if (!observation.report.error) {
    $('received').hidden = false
    groups($('elfRecord'), observation.report.elf, info.elf)
    $('recordSlot').textContent = '报告起点 · ' + hex(observation.report.offset)
  }
  const box = $('runConclusion'),
    summary = document.createElement('strong')
  box.hidden = false
  box.className =
    result.error || !result.build || result.place === false
      ? 'issue'
      : result.place === null
        ? 'neutral'
        : ''
  summary.textContent = result.error || result.title
  box.append(summary)
  if (result.advice) {
    const p = document.createElement('p')
    p.textContent = result.advice
    box.append(p)
  }
}
function demo(kind) {
  const { info, other } = current
  const hash = kind === 'other' ? other : info.elf
  // The simulated report stays fixed if the reader changes the expected slot.
  const line =
    kind === 'short'
      ? 'RUN elf=' + hash.slice(0, 32)
      : 'RUN elf=' + hash + ' slot=' + (kind === 'slot' ? '0x00150000' : '0x00010000')
  observation = { report: readReports(line) }
  for (const b of choices) b.setAttribute('aria-pressed', b.dataset.run === kind)
  draw()
}
function clear() {
  observation = null
  $('runInput').value = $('runStatus').textContent = ''
  draw()
}
export function forgetRun() {
  if (receiver.busy) receiver.stop()
  current = slot = null
  $('jumpRun').hidden = $('runPanel').hidden = true
  $('runGuide').hidden = true
  $('probeHelp').open = false
  $('runConsent').checked = false
  $('runPort').disabled = true
  for (const id of ['runContext', 'fileSlot', 'elfFile', 'runSource']) $(id).replaceChildren()
  clear()
}
export function setBuild(info, name, local, other) {
  current = { info, name, local, other }
  $('jumpRun').hidden = $('runPanel').hidden = false
  $('runDemo').hidden = local
  $('runReal').hidden = !local
  if (!local) demo('same')
  else draw()
}
export function expectedSlot(value) {
  slot = value
  if (current) draw()
}
for (const b of choices) b.onclick = () => demo(b.dataset.run)
$('jumpRun').onclick = () => $('runPanel').scrollIntoView({ block: 'start' })
$('pickBuild').onclick = () => $('chooseApp').click()
$('clearRun').onclick = clear
$('runInput').oninput = () => {
  observation = null
  $('runStatus').textContent = ''
  draw()
}
$('checkRun').onclick = () => {
  observation = { source: '粘贴记录', report: readReports($('runInput').value) }
  draw()
}
$('prepareRun').onclick = () => {
  if (!supported) {
    $('runStatus').textContent =
      '此窗口无法使用 Web Serial。请用电脑上的 Chrome 或 Edge，或将串口监视器里的一行 RUN 粘贴到上方。'
    return
  }
  $('runGuide').hidden = !$('runGuide').hidden
  $('runConsent').checked = false
  $('runPort').disabled = true
}
$('runConsent').onchange = () => {
  $('runPort').disabled = !$('runConsent').checked
}
$('runPort').onclick = async () => {
  if (receiver.busy) {
    receiver.stop()
    $('runPort').disabled = true
    return
  }
  if (!current?.local || !supported || !$('runConsent').checked || $('chooseTable').disabled) return
  const ticket = current
  let timer,
    timeout = false,
    report = null
  clear()
  lock(true)
  $('runStatus').textContent = '请在浏览器里选择实验板的串口。'
  try {
    await receiver.open(
      navigator.serial,
      () => {
        $('runStatus').textContent = '只接收文本，等第一行完整的 RUN。最多等 15 秒。'
        timer = setTimeout(() => {
          timeout = true
          receiver.stop()
        }, 15000)
      },
      (line) => {
        if (current !== ticket || receiver.stopping || !/^RUN(?:\s|$)/.test(line.trim())) return
        report = readReports(line)
        receiver.stop()
      },
    )
    if (ticket !== current) return
    $('runStatus').textContent = timeout
      ? '15 秒内没收到 RUN。请检查端口和板上的程序。'
      : report
        ? '已接收一行 RUN，串口已释放。'
        : '已停止接收。'
    if (report) {
      observation = { source: '串口自报 · 单行', report }
      draw()
    }
  } catch (e) {
    if (current === ticket)
      $('runStatus').textContent =
        e.name === 'NotFoundError'
          ? '已取消选择。'
          : e.message === 'long'
            ? '单行太长，接收已停止。'
            : '读取中断。请检查数据线和端口占用情况，再试一次。'
  } finally {
    clearTimeout(timer)
    lock(false)
  }
}
