import assert from 'node:assert/strict'
import {
  MeasurementBook,
  checkPointer,
  checkScan,
  demoMeasurements,
  examples,
  groupAt,
  recognize,
} from './public/bench.mjs'
import { readBook, pairExample, reportCSV, limit } from './public/records.mjs'
import { inspect } from './public/lessons.mjs'
import { encodeLine, Receiver, validBaud } from './public/serial.mjs'
import { analyze, snapshot } from './public/trace.mjs'

const short = ['OK 302', 'ERROR', 'OK 299', 'OUT 1370', 'OK 301']
for (const lines of [short, demoMeasurements[1]]) {
  const detected = recognize(lines)
  assert.equal(detected, 13)
  assert.equal(inspect(13, lines).value, '301 mm')
  assert.equal(groupAt(1, lines, 'test').valid, 3)
  assert.deepEqual(
    analyze(snapshot(13, 'paste', lines, 0)).points.map((p) => p.n),
    [302, null, 299, null, 301],
  )
}
assert.equal(recognize(['booting', 'HB hb-v2 1 500']), 18)
assert.equal(recognize(['booting', 'cycle=2']), 11)
assert.equal(recognize(['booting', 'cycle=2', 'HB hb-v1 1 500']), 'mixed')
assert.equal(recognize(['ready status=42', 'OK', 'ERROR']), null)
assert.equal(recognize(['found 0x29']), 'scan')
assert.equal(recognize(['ERROR raw=65535 target_us=1500']), 'pointer')
assert.match(inspect(13, ['foo', 'bar']).heading, /没有识别/)
assert.match(inspect(11, ['HB hb-v1 1 500']).heading, /没有识别/)
const book = new MeasurementBook()
for (const rows of demoMeasurements) {
  book.start('test')
  for (const row of rows) book.add(row)
  book.add('OK mm=999')
}
assert.throws(() => book.start())
assert.deepEqual(
  book.groups.map(({ valid, median, delta, span }) => [valid, median, delta, span]),
  [
    [5, 150, 0, 464],
    [3, 301, 1, 3],
    [5, 149, -1, 3],
  ],
)
assert.match(book.summary(), /\+151 mm.*-1 mm/)
assert.deepEqual(
  JSON.parse(book.report()).groups.map((g) => g.lines),
  demoMeasurements,
)
book.undo()
book.start('test')
book.add('OK mm=151')
assert.throws(() => book.start('another'))
assert.deepEqual(JSON.parse(book.report()).partial.rows, ['OK mm=151'])
book.interrupt()
for (const row of demoMeasurements[1]) book.add(row)
assert.equal(book.pending.rows.length, 1)
book.undo()
assert.equal(book.pending, null)
assert.equal(book.groups.length, 2)
assert.equal(groupAt(0, Array(5).fill('ERROR timeout or I2C'), 'test').median, null)
assert.equal(
  groupAt(0, ['OK 150', 'OK 151', 'READY interval_ms=50', 'OK 152', 'OK 153'], 'test').delta,
  null,
)
assert.equal(groupAt(2, ['OK 49', 'OK 150', 'OK 1001', 'hello', 'OK 151'], 'test').median, 150.5)
assert.throws(() => groupAt(2, ['OK 100'], 'test'))
console.log('OK · 跨章节识别、简写、三组五行、无效值、断线残组与初始化边界')

const [prior, later] = pairExample()
const legacy = JSON.parse(prior.report())
legacy.groups[0].delta = 999
legacy.groups[0].points = null
legacy.groups[1].valid = 5
legacy.summary = 'not trusted'
const decode = (x) => readBook(JSON.stringify(x))
assert.deepEqual(decode(legacy), prior)
assert.equal(prior.groups[0].span - later.groups[0].span, 462)
assert.equal(later.groups[0].delta, 5)
const incomplete = new MeasurementBook()
incomplete.start('真机')
for (const line of [
  'OK 150',
  'ERROR',
  'OUT 1426',
  'OK 152',
  'READY interval_ms=50',
  'OK 290',
  '\t=1+2',
  '",=sum(D3)',
  '',
]) {
  if (!incomplete.pending) incomplete.start('真机')
  incomplete.add(line)
}
incomplete.interrupt()
const frozen = readBook(incomplete.report())
assert.equal(frozen.groups[0].median, null)
assert.deepEqual(frozen.pending, incomplete.pending)
incomplete.undo()
assert.equal(frozen.pending.rows.length, 4)
const csv = reportCSV([null, frozen])
assert.equal(csv.split('\r\n').length, 11)
assert.match(csv, /跨初始化/)
assert.match(csv, /已中断/)
assert.ok(csv.includes('"日志 \t=1+2"'))
assert.ok(csv.includes('"日志 "",=sum(D3)"'))
assert.ok(!csv.includes('not trusted'))
assert.throws(() => readBook('a'.repeat(limit + 1)))
assert.throws(() => readBook('{'))
for (const data of [
  null,
  {},
  { ...legacy, units: 'cm' },
  { ...legacy, partial: { rows: [], source: '真机' } },
  { ...legacy, groups: [] },
  { ...legacy, groups: [...legacy.groups, ...legacy.groups] },
])
  assert.throws(() => decode(data))
for (const patch of [
  { source: 'x' },
  { ref: 300 },
  { lines: [1, 2, 3, 4, 5] },
  { lines: demoMeasurements[0].slice(0, 4) },
  { lines: Array(5).fill('OK 150\nOK 155') },
  { lines: Array(5).fill('x'.repeat(1025)) },
]) {
  const doc = JSON.parse(prior.report())
  Object.assign(doc.groups[0], patch)
  assert.throws(() => decode(doc))
}
console.log('OK · 旧版白卡记录、独立副本、部分行、重算与 CSV 转义')

assert.equal(checkScan(['found 0x29', 'count=1']).good, true)
for (const rows of [
  [],
  ['count=0'],
  ['I2C init failed'],
  ['found 0x29'],
  ['found 0x29', 'check bus: status=5'],
  ['found 0x29', 'count=3'],
  ['found 0x52', 'count=1'],
  ['found 0x29', 'found 0x29', 'count=2'],
  ['found 0x29', 'found 0x80', 'count=2'],
  ['found 0x29', 'count=1', 'count=0'],
  ['found 0x29', 'found 0x30', 'count=2'],
  ['found 0x29', 'other', 'count=1'],
])
  assert.equal(checkScan(rows).good, false, rows.join(', '))
assert.equal(checkPointer([]).good, false)
const trial = Object.values(examples.pointer)[0].split('\n')
assert.match(checkPointer(trial).title, /第 5 行应为 IDLE，目标 1500 µs/)
trial[4] = 'IDLE raw=221 target_us=1500'
assert.equal(checkPointer(trial).good, true)
for (const bad of [
  'IDLE raw=221 target_us=1650',
  'OUT raw=221 target_us=1500',
  '',
  'IDLE raw=200 target_us=1500',
]) {
  trial[4] = bad
  assert.match(checkPointer(trial).title, /第 5 行/)
}
for (const rows of [
  [
    'NEAR raw=50 target_us=1650',
    'NEAR raw=249 target_us=1650',
    'IDLE raw=250 target_us=1500',
    'IDLE raw=201 target_us=1500',
    'NEAR raw=200 target_us=1650',
  ],
  [
    'NEAR raw=200 target_us=1650',
    'OUT raw=49 target_us=1500',
    'IDLE raw=220 target_us=1500',
    'IDLE raw=1000 target_us=1500',
    'OUT raw=1001 target_us=1500',
  ],
])
  assert.equal(checkPointer(rows).good, true)
console.log('OK · I²C 提前停止、地址与计数矛盾，指针滞回和首个错误行')

for (const rate of [300, 9600, 115200, 2000000]) assert.ok(validBaud(rate))
for (const rate of [0, -1, 299, 300.25, NaN, '1200', 2000001]) assert.ok(!validBaud(rate))
for (const line of ['', ' ', 'a'.repeat(65), 'PING\n', 'PING\rECHO 1', '测试', 'X\x7f'])
  assert.throws(() => encodeLine(line, 'lf'))
assert.throws(() => encodeLine('PING', 'none'))
assert.equal(encodeLine('PING', 'lf').length, 5)
const writes = [],
  receiver = new Receiver()
let closed = false,
  speed
await assert.rejects(
  receiver.open(
    {},
    () => {},
    () => {},
    -1,
  ),
  /baud/,
)
await assert.rejects(receiver.sendLine('PING', 'lf', true))
const serial = {
  requestPort: async () => ({
    open: async (opt) => {
      speed = opt.baudRate
    },
    close: async () => {
      closed = true
    },
    readable: new ReadableStream(),
    writable: new WritableStream({
      write(bytes) {
        writes.push(new TextDecoder().decode(bytes))
      },
    }),
  }),
}
let resolve
const promise = new Promise((done) => {
  resolve = done
})
const task = receiver.open(serial, resolve, () => {}, 19200)
await promise
assert.equal(speed, 19200)
await assert.rejects(receiver.sendLine('PING', 'lf'))
assert.deepEqual(writes, [])
const first = receiver.sendLine('PING', 'crlf', true)
await assert.rejects(receiver.sendLine('PING', 'lf', true))
assert.equal(await first, 6)
assert.equal(await receiver.sendLine('ECHO 1', 'lf', true), 7)
receiver.stop()
await task
assert.deepEqual(writes, ['PING\r\n', 'ECHO 1\n'])
assert.equal(closed, true)
await assert.rejects(receiver.sendLine('PING', 'lf', true))
console.log('OK · 波特率范围、单行授权、行尾选择、禁止并发写入与关闭后写入')
