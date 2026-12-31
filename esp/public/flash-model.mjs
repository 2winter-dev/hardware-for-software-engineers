import { example, hex, parseDeviceTable, parseTable, start } from './partitions.mjs'
export const capacity = 4 * 1024 * 1024
export const sector = 4096
export const boundaries = [0x1000, 0x8000, 0xe000, 0x10000]
export const roles = ['引导程序', '分区表', '启动选择记录', '应用程序']
export const titles = [
  '开机后，芯片先靠它找到分区表。',
  '告诉引导程序，哪一块可以放应用。',
  '这次会覆盖 otadata。旧的启动选择可能丢失。',
  '本章程序放进 app0。预留的空间和程序本身占用的空间可以不同。',
]
export const names = { 11: 'hello_esp32', 13: 'tof_read', 18: 'Heartbeat' }
export const digest = async (bytes) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
export const rounded = (n) => Math.ceil(n / sector) * sector
export const displaySize = (n) =>
  n >= 1048576
    ? (n / 1048576).toFixed(2).replace(/\.00$/, '') + ' MiB'
    : (n / 1024).toFixed(1).replace(/\.0$/, '') + ' KiB'
export function sameLayout(rows) {
  return (
    rows.length === example.length &&
    rows.every((r, i) =>
      ['type', 'sub', 'offset', 'size', 'name'].every((k) => r[k] === example[i][k]),
    )
  )
}
export function tableOf(image) {
  const bytes = image.subarray(start, start + sector)
  const { rows, verified } = parseTable(bytes, image.byteLength)
  if (!verified) throw Error('unverified')
  return { rows, bytes, verified, capacity: image.byteLength }
}
export async function checkBundle(pkg, chapter) {
  if (
    pkg?.format !== 1 ||
    pkg.chapter !== chapter ||
    !names[chapter] ||
    names[chapter] !== pkg.name ||
    pkg.board !== 'esp32:esp32:esp32' ||
    pkg.core !== '3.3.5' ||
    pkg.flashSize !== capacity ||
    pkg.parts?.length !== 4 ||
    !pkg.source?.length ||
    (await digest(new TextEncoder().encode(pkg.source))) !== pkg.sourceHash
  )
    throw Error('metadata')
  const limits = [start, 0x9000, 0x10000, 0x150000]
  const parts = []
  for (const [i, p] of pkg.parts.entries()) {
    if (
      p.address !== boundaries[i] ||
      !Number.isInteger(p.size) ||
      p.size <= 0 ||
      p.address + rounded(p.size) > limits[i]
    )
      throw Error('bounds')
    const bytes = Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0))
    if (bytes.length !== p.size || (await digest(bytes)) !== p.sha256) throw Error('digest')
    if ((i === 0 || i === 3) && (bytes[0] !== 0xe9 || bytes[12] !== 0 || bytes[13] !== 0))
      throw Error('chip')
    if (i === 1) {
      const table = parseTable(bytes, capacity)
      if (!table.verified || !sameLayout(table.rows)) throw Error('layout')
    }
    parts.push({ ...p, bytes })
  }
  return { ...pkg, parts }
}

// A memory-only teaching model. Never opens a port. Keep a separate pre-write copy.
export function* steps(pkg, original, fault = 'none') {
  if (original.length !== capacity || !sameLayout(tableOf(original).rows)) throw Error('layout')
  const image = new Uint8Array(original)
  let written = 0
  for (const [i, p] of pkg.parts.entries()) {
    image.fill(255, p.address, p.address + rounded(p.size))
    const cut = fault === 'disconnect' && i === 3
    const data = cut ? p.bytes.subarray(0, Math.floor(p.size / 2)) : p.bytes
    image.set(data, p.address)
    written += data.length
    yield { index: i, written, cut }
    if (cut) break
  }
  if (fault === 'corrupt') image[0x10000 + 32] ^= 1
  return { image, written }
}
export async function compareParts(pkg, image) {
  return Promise.all(
    pkg.parts.map(
      async (part) =>
        (await digest(image.subarray(part.address, part.address + part.size))) === part.sha256,
    ),
  )
}
export async function inspectBackup(image) {
  if (![1, 2, 4, 8, 16].some((n) => image.length === n * 1048576)) throw Error('capacity')
  const bytes = image.subarray(start, start + sector)
  const table = parseDeviceTable(bytes, image.length)
  if (!table.verified) throw Error('unverified')
  const sha256 = await digest(image)
  return { ...table, bytes, capacity: image.length, image, sha256 }
}

// Expected final state of the four writes, including erased suffixes and untouched areas.
export function plannedImage(pkg, original) {
  const target = new Uint8Array(original)
  for (const { address, bytes } of pkg.parts) {
    target.set(bytes, address)
    target.fill(255, address + bytes.length, address + rounded(bytes.length))
  }
  return target
}

export const blockSize = 64
// Keep counts and locations, never copies of the backup or raw byte values.
export function scanChanges(before, after) {
  if (before.length !== after.length || before.length % sector) throw Error('capacity')
  const rows = tableOf(before).rows
  const mask = new Uint8Array(before.length / 8)
  const blocks = new Uint8Array(before.length / blockSize)
  const cells = [],
    changed = []
  let total = 0
  for (let offset = 0; offset < before.length; offset += sector) {
    const part = rows.find((r) => r.offset <= offset && offset + sector <= r.offset + r.size)
    const label = part
      ? part.name + ' · ' + hex(part.offset)
      : offset === start
        ? '分区表'
        : rows.some((r) => r.offset <= offset && offset < r.offset + r.size)
          ? '部分覆盖的扇区'
          : '表外区域'
    const cell = { label, offset, count: 0, first: null, last: null }
    for (let j = offset; j < offset + sector; j++) {
      if (before[j] === after[j]) continue
      mask[j >>> 3] |= 1 << (j & 7)
      blocks[Math.floor(j / blockSize)]++
      cell.first ??= j
      cell.last = j
      cell.count++
    }
    if (cell.count) changed.push(cells.length)
    cells.push(cell)
    total += cell.count
  }
  return { blocks, cells, changed, total, mask }
}

export function summarize({ cells, changed }) {
  const areas = new Map()
  for (const i of changed) {
    const { label } = cells[i]
    areas.set(label, (areas.get(label) || 0) + 1)
  }
  return [...areas]
}
