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

import { readFileSync } from 'node:fs'
import {
  capacity,
  steps,
  inspectBackup,
  compareParts,
  checkBundle,
  scanChanges,
  summarize,
  plannedImage,
  blockSize,
  rounded,
} from './public/flash-model.mjs'
import { run } from './public/lessons/build.mjs'
const sourceInfo = JSON.parse(readFileSync(new URL('./build.json', import.meta.url)))
assert.equal(run, sourceInfo.run)
const packages = []
for (const ch of [11, 13, 18]) {
  const raw = (await import('./public/lessons/ch' + ch + '.mjs')).default
  assert.equal(
    createHash('sha256')
      .update(JSON.stringify(raw) + '\n')
      .digest('hex'),
    sourceInfo.sha256[raw.name],
  )
  packages.push(await checkBundle(raw, ch))
  for (const key of ['sha256', 'size', 'address']) {
    const altered = structuredClone(raw)
    altered.parts[3][key] = 0
    await assert.rejects(checkBundle(altered, ch))
  }
  await assert.rejects(checkBundle({ ...raw, board: 'esp32:esp32:esp32s3' }, ch))
}
for (const [i, pkg] of packages.entries()) {
  const original = new Uint8Array(capacity).fill(255)
  for (const part of packages[(i + 1) % 3].parts) original.set(part.bytes, part.address)
  original[0x9000] = 123
  const hash = (await inspectBackup(original)).sha256
  for (const fault of ['none', 'disconnect', 'corrupt']) {
    const it = steps(pkg, original, fault)
    for (let j = 0; j < 4; j++) assert.equal(it.next().value.index, j)
    const result = it.next().value
    assert.deepEqual(await compareParts(pkg, result.image), [true, true, true, fault === 'none'])
    assert.equal((await inspectBackup(original)).sha256, hash)
    assert.equal(result.image[0x9000], 123)
    const target = plannedImage(pkg, original)
    const planDiff = scanChanges(target, result.image)
    assert.equal(planDiff.cells.length, 1024)
    if (fault === 'corrupt') {
      assert.equal(planDiff.total, 1)
      assert.deepEqual(planDiff.changed, [16])
      assert.equal(planDiff.cells[16].first, 0x10020)
      assert.equal(planDiff.cells[16].last, 0x10020)
      assert.equal(planDiff.mask[0x10020 >>> 3], 1)
      assert.equal(planDiff.blocks[0x10000 / blockSize], 1)
    } else if (fault === 'none') {
      assert.equal(planDiff.total, 0)
      assert.deepEqual(planDiff.changed, [])
    } else {
      const app = pkg.parts[3]
      const cut = Math.floor(app.size / 2)
      const tail = app.bytes.subarray(cut)
      assert.equal(planDiff.total, tail.filter((n) => n !== 255).length)
      assert.equal(
        planDiff.cells[planDiff.changed[0]].first,
        app.address + cut + tail.findIndex((n) => n !== 255),
      )
    }
    const diff = summarize(scanChanges(original, result.image))
    assert.ok(diff.some(([label]) => label.startsWith('app0 ')))
    assert.ok(diff.every(([label]) => !label.startsWith('nvs ')))
    assert.equal(
      result.written,
      pkg.parts.reduce((sum, p) => sum + p.size, 0) -
        (fault === 'disconnect' ? Math.ceil(pkg.parts[3].size / 2) : 0),
    )
  }
  const copy = original.slice()
  assert.deepEqual(summarize(scanChanges(original, copy)), [])
  copy[0x9010] = 0
  copy[0x9011] = 0
  assert.deepEqual(summarize(scanChanges(original, copy)), [['nvs · 0x9000', 1]])
  const edges = original.slice()
  for (const address of [0, 63, 64, 4095, 4096, capacity - 1]) edges[address] ^= 255
  const edgeDiff = scanChanges(original, edges)
  assert.deepEqual(edgeDiff.changed, [0, 1, 1023])
  assert.deepEqual(Array.from(edgeDiff.blocks.slice(0, 2)), [2, 1])
  assert.equal(edgeDiff.mask.at(-1), 128)
  assert.equal(edgeDiff.total, 6)
  assert.equal(edgeDiff.cells.at(-1).label, 'coredump · 0x3F0000')
  assert.throws(() => scanChanges(original, edges.subarray(0, 1048576)), /capacity/)
  edges.fill(0, 0, 4096)
  const all = scanChanges(original, edges)
  assert.equal(all.blocks[0], 64)
  assert.equal(all.cells[0].count, 4096)
  copy[0x8000] = 0
  await assert.rejects(inspectBackup(copy), /table/)
}
assert.equal(rounded(3072), 4096)
await assert.rejects(inspectBackup(new Uint8Array(3 * 1024 * 1024)), /capacity/)
console.log('OK · 三组固件摘要，九种模拟烧录结果，备份与扇区对比')

import { snapshot, analyze, parseRecord, sliceOf, taskText } from './public/trace.mjs'
import { archive } from './public/archive.mjs'
const capture = (id, variant, offset = 0) =>
  snapshot(id, 'demo', lessons.find((l) => l.id === id).variants[variant][1], offset)
const flags = (r) => analyze(r).alerts.map((a) => a.line)
assert.deepEqual(flags(capture(11, 2)), [3])
assert.deepEqual(flags(capture(13, 3)), [2, 4])
assert.deepEqual(analyze(capture(13, 3)).stats, [
  '有效 3 次',
  '中位数 301 mm',
  '最小 299 · 最大 302',
])
assert.deepEqual(flags(capture(18, 1)), [4])
assert.deepEqual(flags(capture(18, 2, 99)), [101, 102])
assert.deepEqual(flags(snapshot(18, 'usb', wrap, 1)), [])
assert.match(inspect(18, ['', 'bad'], 99).tip, /第 101 行/)
const three = sliceOf(capture(18, 2), 0, 2)
assert.deepEqual(
  analyze(three).points.map((p) => p.n),
  [null, 440, 560],
)
assert.match(analyze(three).note, /不足 10/)
assert.deepEqual(flags(sliceOf(three, 2, 2)), [])
assert.deepEqual(parseRecord(11, 'cycle=4294967296'), ['hidden'])
assert.deepEqual(parseRecord(13, 'OK mm=65536'), ['hidden'])
assert.deepEqual(parseRecord(18, 'HB hb-v1 1 4294967296'), ['hidden'])
const mixed = snapshot(
  18,
  'paste',
  ['IGNORE private', 'HB private 5 1000', 'HB hb-v1 6 1500', ''],
  4,
)
assert.deepEqual(mixed.rows, [['hidden'], ['other', 5, 1000], ['hb', 6, 1500], ['empty']])
assert.equal(analyze(mixed).hidden, 2)
const task = taskText(mixed)
assert.match(task, /L5 hidden/)
assert.doesNotMatch(task, /private/)
const zipped = await archive(mixed, task).text()
assert.doesNotMatch(zipped, /private/)
for (const file of ['TASK.md', 'capture.json', 'recheck.py', 'LICENSE.txt'])
  assert.ok(zipped.includes(file))
console.log('Trace selection, original line numbers, redaction and ZIP passed')

import { imageInfo, slotsFrom, usage } from './public/image-info.mjs'
for (const pkg of packages) {
  const [boot, table, , application] = pkg.parts
  const data = application.bytes
  const info = await imageInfo(data)
  assert.equal(info.sha256, application.sha256)
  assert.equal(info.hashed, true)
  assert.equal(info.segments.length, 6)
  assert.equal(info.segments[0].offset, 32)
  assert.equal(info.size, info.segments.reduce((n, s) => n + s.size + 8, 24) + info.footer)
  const slots = slotsFrom(table.bytes)
  assert.deepEqual(
    slots.map((s) => s.name),
    ['app0', 'app1'],
  )
  assert.equal(usage(info.size, slots[0].size).fits, true)
  assert.equal(usage(info.size, 288 * 1024).spare, (pkg.chapter === 13 ? -16 : 12) * 1024)
  await assert.rejects(imageInfo(boot.bytes), /引导程序/)
  await assert.rejects(imageInfo(table.bytes), /分区表/)
  await assert.rejects(imageInfo(data.subarray(0, 8)), /太短/)
  await assert.rejects(imageInfo(data.subarray(0, data.length - 16)), /不完整/)
  await assert.rejects(imageInfo(new Uint8Array([...data, 0])), /额外内容/)
  for (const [offset, value, pattern] of [
    [12, 9, /ESP32-S3/],
    [1, 17, /段数/],
    [31, 255, /异常|不完整/],
    [64, data[64] ^ 1, /校验字节/],
    [data.length - 1, data.at(-1) ^ 1, /SHA-256/],
  ]) {
    const sample = data.slice()
    sample[offset] = value
    await assert.rejects(imageInfo(sample), pattern)
  }
  const noHash = data.slice(0, -32)
  noHash[23] = 0
  assert.equal((await imageInfo(noHash)).hashed, false)
}
assert.throws(() => slotsFrom(old), /校验和/)
assert.throws(() => slotsFrom(broken), /无法核对/)
assert.throws(() => slotsFrom(sector([example[0]])), /应用分区/)
assert.throws(() => slotsFrom(sector([{ ...example[2], offset: 0x11000 }])), /对齐/)
assert.equal(usage(4096, 4096).spare, 0)
assert.equal(usage(4097, 4096).spare, -4096)
console.log('OK · 应用镜像结构、分区容量、芯片型号、数据段与摘要检查')

import { readReports, compareRun } from './public/run-report.mjs'
import { embeddedElf } from './public/image-info.mjs'
const ids = packages.map((pkg) => embeddedElf(pkg.parts[3].bytes))
assert.equal(new Set(ids).size, 3)
assert.equal(embeddedElf(new Uint8Array(512)), null)
assert.equal(embeddedElf(new Uint8Array(512).fill(255)), null)
assert.equal(ids[2], Buffer.from(packages[2].parts[3].bytes).subarray(0xb0, 0xd0).toString('hex'))
const reportLine = (elf, slot = '00010000') => 'RUN elf=' + elf + ' slot=0x' + slot
const line18 = reportLine(ids[2])
const report18 = readReports('boot\r\n' + line18 + '\r\n' + reportLine(ids[2].toUpperCase()))
assert.equal(report18.elf, ids[2])
assert.equal(report18.offset, 0x10000)
assert.equal(compareRun(ids[2], example[2], report18).build, true)
assert.equal(compareRun(ids[2], example[2], report18).place, true)
assert.equal(compareRun(ids[2], example[3], report18).place, false)
assert.equal(compareRun(ids[2], null, report18).place, null)
assert.equal(compareRun(ids[1], example[2], report18).build, false)
assert.ok(compareRun(null, example[2], report18).error)
for (const text of [
  '',
  'HB hb-v1 1 500',
  'RUN unavailable',
  line18 + ' extra',
  line18.slice(0, 32),
  reportLine('f'.repeat(64)),
  reportLine(ids[2], '00001000'),
  reportLine(ids[2], '01000000'),
  line18 + '\n' + reportLine(ids[0]),
  line18 + '\n' + reportLine(ids[2], '150000'),
  line18 + '\nRUN elf=truncated',
  'x'.repeat(16385),
])
  assert.ok(readReports(text).error)
console.log('OK · 构建摘要、分区起点、空值、冲突和不完整记录')

import { demoBackup, matchBackup, validBackupSize } from './public/backup-match.mjs'
for (const [index, pkg] of packages.entries()) {
  const other = packages[(index + 1) % packages.length]
  const application = pkg.parts[3].bytes
  const second = demoBackup(pkg, other, 'second')
  const first = matchBackup(application, second)
  assert.equal(first.matches, 1)
  assert.equal(first.rows[1].status, 'same')
  assert.equal(first.rows[0].status, 'different')
  // Tail bytes outside the known application are not part of this comparison.
  second[0x150000 + application.length] ^= 0xff
  assert.equal(matchBackup(application, second).matches, 1)
  const damaged = matchBackup(application, demoBackup(pkg, other, 'changed'))
  assert.equal(damaged.matches, 0)
  assert.equal(damaged.rows[1].first, 32)
  assert.equal(damaged.rows[1].count, 1)
  assert.equal(matchBackup(application, demoBackup(pkg, other, 'both')).matches, 2)
  second.set(
    sector([
      { ...example[0] },
      { ...example[2], offset: 0x20000, size: 0x10000 },
      { ...example[3], offset: 0x230000 },
    ]),
    0x8000,
  )
  second.set(application, 0x230000)
  const moved = matchBackup(application, second)
  assert.equal(moved.rows[0].status, 'small')
  assert.equal(moved.rows[1].offset, 0x230000)
  assert.equal(moved.matches, 1)
  second[0x8000] = 0
  assert.throws(() => matchBackup(application, second), /分区表/)
  assert.throws(() => matchBackup(application, standard), /整片备份/)
}
assert.equal(validBackupSize(3 * 1048576), false)
assert.match(readReports(line18 + '\n12:00:00 -> ' + reportLine(ids[1])).error, /第 2 行/)
assert.match(compareRun(ids[1], example[3], report18).title, /起点也不同/)
assert.match(compareRun(ids[1], null, report18).title, /分区待核对/)
console.log('OK · 备份中的应用位置、重复副本、单字节差异、不同分区布局与混合时间戳')

await import('./test-flash.mjs')
await import('./test-trace.mjs')
await import('./test-bench.mjs')
