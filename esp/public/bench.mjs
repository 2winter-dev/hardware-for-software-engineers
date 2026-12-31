// Pure checks shared by the three bench tools. Never perform I/O on a device.
import { parseRecord } from './trace.mjs'
import { plain } from './serial.mjs'

const scanLine =
  /^(?:found 0x([0-9a-fA-F]{2})|count=([0-9]+)|check bus: status=([0-9]+)|I2C init failed)$/
const positionLine = /^(IDLE|NEAR|ERROR|OUT) raw=([0-9]+) target_us=([0-9]+)$/
export function recognize(lines) {
  const hits = new Set()
  for (const raw of lines) {
    const s = raw.trim()
    if (!s) continue
    if (scanLine.test(s)) hits.add('scan')
    else if (positionLine.test(s)) hits.add('pointer')
    else
      for (const id of [11, 13, 18]) {
        if (parseRecord(id, s)[0] !== 'hidden') {
          hits.add(id)
          break
        }
      }
  }
  return hits.size > 1 ? 'mixed' : ([...hits][0] ?? null)
}
export const examples = {
  scan: {
    找到目标地址: 'found 0x29\ncount=1',
    无人应答: 'count=0',
    扫描中断: 'found 0x29\ncheck bus: status=5',
    两个地址: 'found 0x29\nfound 0x3C\ncount=2',
    少了最后一行: 'found 0x29',
  },
  pointer: {
    复位后出错:
      'IDLE raw=300 target_us=1500\nNEAR raw=199 target_us=1650\nNEAR raw=221 target_us=1650\nERROR raw=65535 target_us=1500\nNEAR raw=221 target_us=1650\nIDLE raw=300 target_us=1500',
    门槛两边:
      'IDLE raw=250 target_us=1500\nNEAR raw=200 target_us=1650\nNEAR raw=249 target_us=1650\nIDLE raw=250 target_us=1500',
    '状态对，脉宽错': 'IDLE raw=300 target_us=1500\nNEAR raw=199 target_us=1500',
  },
}
const answer = (title, note, good = false) => ({ title, note, good })
export function checkScan(lines) {
  const found = []
  let total
  if (!lines.length)
    return answer('还没拿到记录', '空窗口和 count=0 不同。复制从开机到扫描结束的原文。')
  for (const [i, line] of lines.entries()) {
    const match = scanLine.exec(line.trim()),
      row = '第 ' + (i + 1) + ' 行'
    if (total != null)
      return answer(row + ' 已经超过本轮结尾', 'count 是一轮的最后一行。若中途重启，请分开核对。')
    if (!match)
      return answer(row + ' 格式不对', '请只保留第 7 章扫描程序的输出，去掉电脑时间和启动提示。')
    if (match[1]) {
      const n = parseInt(match[1], 16)
      if (n < 8 || n > 0x77)
        return answer(row + ' 不在扫描范围内', '本例只查询 0x08 到 0x77 的七位地址。')
      if (n <= found.at(-1))
        return answer(
          row + ' 地址重复或倒退',
          '本程序每轮按从小到大的顺序查询。请检查是否混入了下一轮。',
        )
      found.push(n)
    } else if (match[2]) total = Number(match[2])
    else if (match[3])
      return answer(
        row + ' 扫描中断，状态码 ' + match[3],
        '此前有 ' + found.length + ' 个地址应答。保留原始状态码，按第 13 章先检查总线和供电。',
      )
    else return answer(row + ' 总线初始化失败', '先核对板型、SDA 和 SCL 的引脚，再试一次。')
  }
  if (total == null)
    return answer(
      '没有收到结尾的 count',
      '记录里已有 ' + found.length + ' 个地址应答，还不知道扫描是否结束。',
    )
  if (total !== found.length)
    return answer(
      '地址行数和 count 不一致',
      '收到 ' + found.length + ' 行 found。检查开头有没有漏行，重新采一整轮。',
    )
  if (total === 0)
    return answer('扫描结束，没有地址应答', '先断电，再核对模块供电、地线和两根信号线。')
  if (!found.includes(0x29))
    return answer(
      '没有找到预期的 0x29',
      '检查板上型号和实际地址。0x52 是把 0x29 左移一位后的数，不是本例查找的七位地址。',
    )
  if (total > 1)
    return answer(
      '0x29 有应答，另外还有 ' + (total - 1) + ' 个地址',
      '本例预期只接一个模块。先核对下方的记录和接线，不能从地址数推出实物数量。',
    )
  return answer(
    '扫完了，0x29 有应答',
    '下一步换用第 13 章的测距程序。只有看到距离跟着白卡变化，才知道模块是否在测量。',
    true,
  )
}

// Same decisions and first-error semantics as chapter 15, check_pointer.py.
export function checkPointer(lines) {
  if (!lines.length) return answer('请先放入日志', '从刚启动、指针待机的第一行开始。')
  let near = false
  for (const [i, line] of lines.entries()) {
    const match = positionLine.exec(line.trim()),
      row = '第 ' + (i + 1) + ' 行'
    if (!match) return answer(row + '格式不对', '不要带电脑时间、空行或重启信息。保留原始行号。')
    const [, state, raw, target] = match,
      mm = Number(raw),
      last = near
    let expected
    if (state === 'ERROR' || mm < 50 || mm > 1000) {
      near = false
      expected = state === 'ERROR' ? 'ERROR' : 'OUT'
    } else {
      near = mm <= 200 || (near && mm < 250)
      expected = near ? 'NEAR' : 'IDLE'
    }
    const us = near ? 1650 : 1500
    if (state !== expected || +target !== us)
      return answer(
        row + '应为 ' + expected + '，目标 ' + us + ' µs。',
        (expected === 'ERROR' || expected === 'OUT'
          ? '出错或越界后，指针应回到待机位置，清掉靠近状态。'
          : last
            ? '上一行处于靠近状态，读数达到 250 mm 才归位。'
            : '之前在待机，读数到 200 mm 或更近才偏转。') +
          ' 这行写的是 ' +
          state +
          '，目标 ' +
          target +
          ' µs。',
      )
  }
  return answer(
    lines.length + ' 行都符合规则',
    '这里只能验证程序发出的指令。指针是否真的转到目标位置，还要对照实物。',
    true,
  )
}
export const marks = [150, 300, 150]
export const demoMeasurements = [
  ['OK mm=149', 'OK mm=151', 'OK mm=612', 'OK mm=150', 'OK mm=148'],
  ['OK mm=302', 'ERROR timeout or I2C', 'OK mm=299', 'OUT mm=1370', 'OK mm=301'],
  ['OK mm=150', 'OK mm=148', 'OK mm=149', 'OK mm=151', 'OK mm=149'],
]
export function groupAt(index, rows, source) {
  const ref = marks[index]
  if (!ref || rows.length !== 5) throw Error('需要连续五行')
  const records = rows.map((s) => parseRecord(13, plain(s)))
  const points = records.map(([kind, n]) => (kind === 'ok' && n >= 50 && n <= 1000 ? n : null))
  const values = points.filter((n) => n != null).sort((a, b) => a - b)
  const n = values.length
  const median = n ? (values[(n - 1) >> 1] + values[n >> 1]) / 2 : null
  const boundary = records.some(([k]) => ['ready', 'init', 'wire'].includes(k))
  // A reset splits runs. Don't summarize a mixed group as a stationary measurement.
  const validMedian = boundary ? null : median
  return {
    ref,
    source,
    lines: [...rows],
    points,
    valid: n,
    median: validMedian,
    delta: validMedian == null ? null : validMedian - ref,
    span: !boundary && n ? values[n - 1] - values[0] : null,
    boundary,
    unknown: records.filter(([k]) => k === 'hidden' || k === 'empty').length,
  }
}

export class MeasurementBook {
  groups = []
  pending = null
  start(source) {
    if (this.pending || this.groups.length >= marks.length) throw Error('已在采集或已完成')
    this.pending = { source, rows: [] }
  }
  add(line) {
    if (!this.pending || this.pending.interrupted) return
    const { source, rows } = this.pending
    rows.push(line)
    if (rows.length === 5) {
      this.groups.push(groupAt(this.groups.length, rows, source))
      this.pending = null
    }
  }
  interrupt() {
    if (this.pending) this.pending.interrupted = true
  }
  undo() {
    if (this.pending) this.pending = null
    else this.groups.pop()
  }
  summary() {
    const [first, far, again] = this.groups
    const result = []
    if (first?.median != null && far?.median != null)
      result.push(
        '移远后中位数变化 ' + signed(far.median - first.median) + ' mm，参考变化为 +150 mm。',
      )
    if (first?.median != null && again?.median != null)
      result.push('回到原处，最后一次和第一次相差 ' + signed(again.median - first.median) + ' mm。')
    if (this.groups.some((g) => g.boundary))
      result.push('遇到初始化标记，这组可能跨过一次重启。保留原文，把白卡放稳后重新采集。')
    if (this.groups.some((g) => g.valid !== 5))
      result.push('有未采用的行，不能把它们当成 0 mm，也不要用下一行补齐。')
    if (this.groups.some((g) => g.unknown))
      result.push('存在未识别的行，请核对程序、输出格式和空行。')
    if (new Set(this.groups.map((g) => g.source)).size > 1)
      result.push('几组来源不同，不能当作一次实测。')
    return result.join(' ')
  }
  report() {
    return (
      JSON.stringify(
        {
          experiment: '白卡往返',
          units: 'mm',
          groups: this.groups,
          partial: this.pending,
          summary: this.summary(),
        },
        null,
        2,
      ) + '\n'
    )
  }
}
export const signed = (n) => (n == null ? '—' : (n > 0 ? '+' : '') + n)
