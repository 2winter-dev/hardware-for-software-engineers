import assert from 'node:assert/strict'
import { Receiver } from './public/serial.mjs'
import { inspect } from './public/lessons.mjs'
import { explain } from './public/study.mjs'
import { plot } from './public/plot.mjs'
import { snapshot, analyze, sliceOf, taskText } from './public/trace.mjs'

async function receive(chunks, stop = false) {
  const receiver = new Receiver()
  const lines = []
  let error = null
  const serial = {
    requestPort: async () => ({
      open: async () => {},
      close: async () => {},
      readable: new ReadableStream({
        start(controller) {
          for (const text of chunks) controller.enqueue(new TextEncoder().encode(text))
        },
      }),
    }),
  }
  try {
    await receiver.open(
      serial,
      () => {},
      (line) => {
        lines.push(line)
        if (stop || line === 'end') receiver.stop()
      },
    )
  } catch (e) {
    error = e.message
  }
  assert.equal(receiver.busy, false)
  return { lines, error }
}
const full = 'x'.repeat(1024)
assert.deepEqual(await receive(['valid\n' + full + 'x']), { lines: ['valid'], error: 'long' })
assert.deepEqual(await receive([full + '\r', '\nend\n']), { lines: [full, 'end'], error: null })
assert.deepEqual(await receive(['first\nsecond\n' + full + 'x'], true), {
  lines: ['first'],
  error: null,
})

function graph(id, lines, build) {
  const svg = { setAttribute() {} }
  plot(svg, id, lines, -1, build)
  assert.doesNotMatch(svg.innerHTML, /NaN|Infinity/)
  return svg.innerHTML
}
const hb = ['HB hb-v1 1 500', 'HB hb-v1 2 4294968296', 'HB hb-v1 3 1500']
assert.match(inspect(18, hb, 100).tip, /第 102 行.*第 103 行/)
assert.match(graph(18, hb), /×.*>1000</)
assert.doesNotMatch(graph(18, hb), />500</)
assert.match(graph(18, ['HB hb-v1 1 500', 'HB other 2 1000']), /class="bad".*>500</)
assert.match(graph(18, ['HB hb-v1 1 500', 'HB hb-v1 4 1000']), /class="bad".*>500</)
const eleven = Array.from(
  { length: 11 },
  (_, i) => 'HB hb-v1 ' + i + ' ' + (i === 0 ? 60 : 500 * i),
)
assert.match(graph(18, eleven), />440</)
assert.match(explain(18, hb[1]), /不同/)
const v2 = eleven.slice(1).map((s) => s.replace('hb-v1', 'hb-v2'))
assert.equal(inspect(18, v2).warn, true)
assert.equal(inspect(18, v2, 100, 'hb-v2').warn, false)
assert.match(inspect(18, v2, 100, 'hb-v1').tip, /第 101 行，版本与 hb-v1 不符/)
assert.match(graph(18, v2), /class="bad"/)
assert.doesNotMatch(graph(18, v2, 'hb-v2'), /class="bad"/)
assert.match(explain(18, v2[0], 'hb-v2'), /版本是 hb-v2/)
assert.match(explain(18, hb[0], 'hb-v2'), /预期的 hb-v2 不符/)
const demo = snapshot(18, 'demo', v2, 0, 'hb-v2')
assert.equal(demo.expectedBuild, 'hb-v1')
assert.equal(analyze(demo).alerts.length, 10)
for (const source of ['usb', 'paste']) {
  const mixed = [...v2]
  mixed[4] = mixed[4].replace('hb-v2', 'private-version')
  const record = sliceOf(snapshot(18, source, mixed, 100, 'hb-v2'), 3, 5)
  assert.equal(record.format, 2)
  assert.equal(record.expectedBuild, 'hb-v2')
  assert.deepEqual(record.rows, [
    ['hb', 4, 2000],
    ['other', 5, 2500],
    ['hb', 6, 3000],
  ])
  assert.equal(analyze(record).hidden, 1)
  assert.match(taskText(record), /预期 hb-v2/)
  assert.match(taskText(record), /L105 版本与 hb-v2 不符/)
  assert.doesNotMatch(taskText(record) + JSON.stringify(record), /private-version|hb-v1/)
  const unknown = snapshot(18, source, mixed, 0, 'private-version')
  assert.equal(unknown.expectedBuild, 'hb-v1')
  assert.equal(analyze(unknown).hidden, 10)
}
assert.equal(
  inspect(13, ['OK mm=000123', 'OK mm=1001', 'OK mm=300', 'OK mm=302', 'OUT mm=1370']).value,
  '301 mm',
)
assert.match(explain(13, 'OK mm=1001'), /别拿/)
assert.match(explain(13, 'ERROR timeout or I2C'), /超时.*I²C 发送失败/)
assert.match(explain(13, 'ERROR tof.init: check 0x29'), /0x29/)
const restarted = [...Array(5).fill('OK mm=150'), 'READY interval_ms=50']
assert.equal(inspect(13, restarted).value, '—')
assert.equal(inspect(13, [...restarted, 'OK mm=300']).value, '300 mm')
assert.equal(inspect(13, [...restarted, ...Array(5).fill('OK mm=300')]).value, '300 mm')
assert.equal(inspect(13, [...restarted.slice(0, 5), 'ERROR Wire.begin']).value, 'ERROR')
assert.doesNotMatch(graph(13, ['OK mm=150', 'READY interval_ms=50', 'OK mm=300']), /class="line"/)
assert.doesNotMatch(graph(13, ['OUT mm=1370']), /1370/)
for (const [chapter, lines] of [
  [18, ['HB hb-v1 1 500', '', '', '', 'HB hb-v1 2 1100']],
  [11, ['cycle=1', '', '', '', 'cycle=3']],
  [11, ['cycle=1', '', '', '', 'Hello, Bichon!']],
]) {
  const record = snapshot(chapter, 'usb', lines, 200)
  const [alert] = analyze(record).alerts
  assert.equal(alert.line, 205)
  assert.equal(alert.from, 0)
  assert.equal(analyze(sliceOf(record, alert.from, 4)).alerts[0].reason, alert.reason)
}
const rollover = ['Hello, Bichon!', 'cycle=4294967295', 'cycle=0', 'cycle=1']
assert.equal(inspect(11, rollover).warn, false)
assert.deepEqual(analyze(snapshot(11, 'paste', rollover, 0)).alerts, [])
assert.equal(inspect(11, ['cycle=1', 'Hello, Bichon!', 'cycle=2']).warn, true)
console.log('OK · 串口行边界、预期版本与脱敏、异常心跳与小图、读数有效性和计数回绕')
