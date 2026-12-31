// ZIP_STORED writer adapted from the book's template/badge_export.js.
import { checker, license } from './checker.mjs'
export function archive(record, task) {
  const encoder = new TextEncoder()
  function crc32(bytes) {
    let crc = 0xffffffff
    for (const byte of bytes) {
      crc ^= byte
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
    return (crc ^ 0xffffffff) >>> 0
  }

  // ZIP_STORED. Each directory entry repeats the corresponding local header's
  // version, flags, method, timestamp, CRC, sizes and two string lengths.
  const chunks = [],
    directory = []
  let position = 0,
    directorySize = 0
  function add(filename, data) {
    const name = encoder.encode(filename)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(12, 0x21, true) // 1980-01-01, a deterministic DOS date
    local.setUint32(14, crc32(data), true)
    local.setUint32(18, data.length, true)
    local.setUint32(22, data.length, true)
    local.setUint16(26, name.length, true)
    chunks.push(local, name, data)

    const entry = new DataView(new ArrayBuffer(46))
    entry.setUint32(0, 0x02014b50, true)
    entry.setUint16(4, 20, true)
    new Uint8Array(entry.buffer).set(new Uint8Array(local.buffer, 4), 6)
    entry.setUint32(42, position, true)
    directory.push(entry, name)
    directorySize += entry.byteLength + name.length
    position += local.byteLength + name.length + data.length
  }

  add('TASK.md', encoder.encode(task))
  add('capture.json', encoder.encode(JSON.stringify(record, null, 2) + '\n'))
  add('recheck.py', encoder.encode(checker))
  add('LICENSE.txt', encoder.encode(license))
  const count = directory.length / 2
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, count, true)
  end.setUint16(10, count, true)
  end.setUint32(12, directorySize, true)
  end.setUint32(16, position, true)
  return new Blob([...chunks, ...directory, end], { type: 'application/zip' })
}
