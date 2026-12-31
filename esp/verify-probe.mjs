// Exercise the same image parser as the browser against the real build products.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { imageInfo, slotsFrom } from './public/image-info.mjs'
const file = (ext) => readFile(join(process.argv[2], 'BuildProbe.ino.' + ext))
const info = await imageInfo(await file('bin'))
assert.ok(info.elf)
assert.equal(
  info.elf,
  createHash('sha256')
    .update(await file('elf'))
    .digest('hex'),
)
assert.ok(
  slotsFrom(await file('partitions.bin')).some((r) => r.offset === 0x10000 && info.size <= r.size),
)
console.log('BuildProbe ELF digest and application slot checked')
