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
