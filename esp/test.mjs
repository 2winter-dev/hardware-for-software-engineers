import assert from 'node:assert/strict'
import { lessons, inspect } from './public/lessons.mjs'
const expected = [
  ['程序正在反复执行', '没看到开机问候', '计数中断了'],
  [
    '最近五行有 5 条有效读数',
    '超出本章的测量范围',
    '这次没有可靠距离',
    '最近五行有 3 条有效读数',
    '最近五行有 5 条有效读数',
  ],
  ['这段记录符合要求', '有记录需要复查', '有记录需要复查'],
]
for (const [i, lesson] of lessons.entries()) {
  for (const [k, [name, rows]] of lesson.variants.entries()) {
    assert.equal(inspect(lesson.id, rows).heading, expected[i][k], name)
  }
}
assert.match(inspect(18, lessons[2].variants[2][1]).tip, /440 ms.*560 ms/)
const wrap = Array.from({ length: 10 }, (_, i) =>
  ['HB', 'hb-v1', (4294967293 + i) >>> 0, (4294966296 + i * 500) >>> 0].join(' '),
)
assert.equal(inspect(18, wrap).heading, expected[2][0])
for (const bad of ['HB hb-v1 0 4294967296', 'HB old 0 0', 'HB ?', 'not a frame']) {
  assert.equal(inspect(18, [bad, ...wrap]).warn, true)
}
console.log('OK · 11 个场景、序号和时间回绕、异常记录')

import { plain, Receiver } from './public/serial.mjs'
import { questions } from './public/study.mjs'
for (const lesson of lessons) assert.equal(questions[lesson.id].length, lesson.variants.length)
assert.equal(inspect(13, lessons[1].variants[3][1]).value, '301 mm')
assert.equal(inspect(13, lessons[1].variants[4][1]).value, '150 mm')
assert.equal(
  inspect(13, ['OK mm=151', 'OK mm=150', 'ERROR', 'OUT mm=1234', 'ERROR']).value,
  '150.5 mm',
)
assert.equal(inspect(13, Array(5).fill('ERROR')).value, '—')
assert.equal(plain('\x1b[31m你好\x1b[0m'), '你好')
assert.equal(plain('test\x1b['), 'test')
const receiver = new Receiver()
await assert.rejects(
  receiver.open({
    requestPort: async () => {
      throw Error('cancel')
    },
  }),
  /cancel/,
)
assert.equal(receiver.busy, false)
for (const kind of ['stop', 'long', 'disconnect']) {
  const events = [],
    rows = []
  const serial = {
    requestPort: async () => ({
      open: async (opt) => events.push(opt.baudRate),
      readable: new ReadableStream({
        start(c) {
          const bytes = new TextEncoder().encode(
            kind === 'long' ? 'x'.repeat(1025) : '你好\r\ncycle=42\n',
          )
          c.enqueue(bytes.slice(0, 2))
          c.enqueue(bytes.slice(2, 9))
          c.enqueue(bytes.slice(9))
          if (kind === 'disconnect') c.close()
        },
        cancel() {
          events.push('cancel')
        },
      }),
      close: async () => events.push('close'),
    }),
  }
  const task = receiver.open(
    serial,
    () => events.push('ready'),
    (line) => {
      rows.push(line)
      if (rows.length === 2 && kind === 'stop') receiver.stop()
    },
  )
  if (kind === 'stop') {
    await task
    assert.deepEqual(events, [115200, 'ready', 'cancel', 'close'])
    assert.deepEqual(rows, ['你好', 'cycle=42'])
  } else await assert.rejects(task, new RegExp(kind))
  assert.equal(receiver.busy, false)
  assert.equal(events.at(-1), 'close')
}
console.log('OK · 中位数、串口分包、取消授权、主动停止、超长行和断线')

import { createHash } from 'node:crypto'
import { parseTable, inspectBoard, example, start } from './public/partitions.mjs'
import * as esptool from './public/vendor/esptool-0.8.3.mjs'
assert.equal(typeof esptool.ESPLoader.prototype.detectChip, 'function')
assert.equal(typeof esptool.ESPLoader.prototype.readFlash, 'function')
assert.equal(typeof esptool.Transport.prototype.disconnect, 'function')
function sector(entries) {
  const table = Buffer.alloc(4096, 255)
  let i = 0
  for (const { name, type, sub, offset, size } of entries) {
    table.fill(0, i, i + 32)
    table.writeUInt16LE(0x50aa, i)
    table[i + 2] = type
    table[i + 3] = sub
    table.writeUInt32LE(offset, i + 4)
    table.writeUInt32LE(size, i + 8)
    table.write(name, i + 12)
    i += 32
  }
  table.writeUInt16LE(0xebeb, i)
  createHash('md5')
    .update(table.subarray(0, i))
    .digest()
    .copy(table, i + 16)
  return table
}
const standard = sector(example)
assert.deepEqual(parseTable(standard, 4194304), { rows: example, verified: true })
assert.deepEqual(parseTable(standard.subarray(0, 3072)).rows, example)
const broken = Buffer.from(standard)
broken[12] = 70
assert.throws(() => parseTable(broken), /checksum/)
assert.throws(() => parseTable(standard, 1048576), /bounds/)
assert.throws(() => parseTable(sector([example[0], example[0]])), /bounds/)
assert.throws(() => parseTable(new Uint8Array(4096)), /table/)
assert.throws(() => parseTable(new Uint8Array(1234)), /size/)
const old = Buffer.from(standard)
old.fill(255, 192)
assert.equal(parseTable(old).verified, false)
async function boardTest(mode) {
  const history = []
  const signal = new AbortController()
  class Transport {
    async disconnect() {
      history.push('closed')
    }
  }
  class ESPLoader {
    async detectChip() {
      this.chip = {
        CHIP_NAME: mode === 'other' ? 'ESP32-S3' : 'ESP32',
        getChipDescription: async () => 'ESP32 mock',
      }
      this.secureDownloadMode = mode === 'secure'
    }
    async runStub() {
      history.push('ram')
      this.IS_STUB = true
    }
    async detectFlashSize() {
      return '4MB'
    }
    flashSizeBytes() {
      return 4194304
    }
    async readFlash(address, len) {
      if (address === start) return mode === 'old' ? old : standard
      history.push(address)
      if (mode === 'cancel') signal.abort()
      if (mode === 'drop') throw Error('disconnect')
      if (mode === 'short') return new Uint8Array(500)
      const data = new Uint8Array(len)
      if (!address && mode !== 'different') data.set(standard, start)
      return data
    }
    async after() {
      history.push('reset')
    }
  }
  const task = inspectBoard(
    {},
    { Transport, ESPLoader },
    { backup: mode !== 'table', signal: signal.signal },
  )
  const failure = {
    secure: /protected/,
    other: /unsupported/,
    cancel: /abort/i,
    old: /unverified/,
    drop: /disconnect/,
    short: /short/,
    different: /changed/,
  }[mode]
  if (failure) await assert.rejects(task, failure)
  else {
    const result = await task
    assert.equal(result.capacity, 4194304)
    if (mode === 'table') assert.equal(result.image, null)
    else {
      assert.equal(result.image.length, 4194304)
      assert.equal(history.length, 67)
    }
  }
  assert.equal(history.at(-1), 'closed')
  if (['other', 'secure'].includes(mode)) assert.deepEqual(history, ['closed'])
  else assert.equal(history.at(-2), 'reset')
}
for (const mode of [
  'table',
  'image',
  'cancel',
  'secure',
  'other',
  'old',
  'drop',
  'short',
  'different',
])
  await boardTest(mode)
console.log('OK · 分区表、整片模拟备份、异常退出与端口释放')
