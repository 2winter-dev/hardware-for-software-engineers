import assert from 'node:assert/strict'
import { parseDeviceTable, inspectBoard } from './public/partitions.mjs'
import sample from './public/lessons/ch11.mjs'

const compact = Buffer.from(sample.parts[1].data, 'base64')
assert.equal(compact.length, 3072)
assert.equal(parseDeviceTable(compact).verified, true)
const oldTable = Buffer.from(compact)
oldTable.fill(255, 192)
assert.equal(parseDeviceTable(oldTable).verified, false)
const gap = Buffer.from(oldTable)
gap.fill(255, 32, 64)
assert.throws(() => parseDeviceTable(gap), /table/)
const misaligned = Buffer.from(oldTable)
misaligned.writeUInt32LE(0x11000, 68)
misaligned.writeUInt32LE(0x130000, 72)
assert.throws(() => parseDeviceTable(misaligned), /alignment/)

for (const stage of ['short', 'chip', 'size', 'capacity']) {
  const cancel = new AbortController()
  const calls = []
  class Transport {
    async disconnect() {
      calls.push('close')
    }
  }
  class ESPLoader {
    async detectChip() {
      this.chip = {
        CHIP_NAME: 'ESP32',
        getChipDescription: async () => {
          if (stage === 'chip') cancel.abort()
          return 'Mock'
        },
      }
    }
    async runStub() {
      calls.push('stub')
      this.IS_STUB = true
    }
    async detectFlashSize() {
      if (stage === 'size') cancel.abort()
      return 'test'
    }
    flashSizeBytes() {
      return (stage === 'capacity' ? 3 : 4) * 1048576
    }
    async readFlash() {
      calls.push('read')
      return compact
    }
    async after() {
      calls.push('reset')
    }
  }
  const task = inspectBoard({}, { Transport, ESPLoader }, { signal: cancel.signal })
  await assert.rejects(
    task,
    stage === 'short' ? /short/ : stage === 'capacity' ? /capacity/ : /abort/i,
  )
  assert.equal(calls.includes('read'), stage === 'short')
  assert.equal(calls.includes('stub'), stage !== 'chip')
  assert.deepEqual(calls.slice(-2), ['reset', 'close'])
}
console.log('OK · 分区表短读、错位、空洞与中途取消')
