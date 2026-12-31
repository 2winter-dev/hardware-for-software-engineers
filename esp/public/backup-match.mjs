import { capacity, tableOf } from './flash-model.mjs'
import { appSlots, ImageError } from './image-info.mjs'

// The caller supplies a validated single application. Only compare a window
// of that exact length at each application partition's own starting offset.
export function validBackupSize(size) {
  return [1, 2, 4, 8, 16].includes(size / 1048576)
}

export function matchBackup(application, image) {
  if (!validBackupSize(image.length))
    throw new ImageError('请选择 1、2、4、8 或 16 MiB 的整片备份，不要选单独的应用或分区表。')
  if (!application.length) throw new ImageError('请先打开一份应用文件。')
  let table
  try {
    table = tableOf(image)
  } catch {
    throw new ImageError(
      '在 0x8000 没有读到校验通过的分区表。请确认是经典 ESP32 的整片备份，且分区表在默认位置。',
    )
  }
  const rows = appSlots(table.rows).map(({ name, offset, size }) => {
    const row = { name, offset, size }
    if (application.length > size) return { ...row, status: 'small' }
    let count = 0,
      first = null
    for (let i = 0; i < application.length; i++) {
      if (application[i] === image[offset + i]) continue
      count++
      first ??= i
    }
    return { ...row, status: count ? 'different' : 'same', count, first }
  })
  return {
    rows,
    length: application.length,
    matches: rows.filter((r) => r.status === 'same').length,
  }
}

export function demoBackup(pkg, other, mode) {
  // Build an in-memory teaching snapshot from the bundled examples.
  const image = new Uint8Array(capacity).fill(255)
  for (const part of pkg.parts) image.set(part.bytes, part.address)
  const [a, b] = appSlots(tableOf(image).rows)
  const target = pkg.parts[3].bytes
  if (mode !== 'both') {
    image.fill(255, a.offset, a.offset + a.size)
    image.set(other.parts[3].bytes, a.offset)
  }
  image.set(target, b.offset)
  if (mode === 'changed') image[b.offset + 32] ^= 1
  return image
}
