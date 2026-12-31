import { md5 } from './vendor/md5.mjs'

// One ESP-IDF partition-table sector at the default location used by our board.
export const start = 0x8000
export const example = [
  { name: 'nvs', type: 1, sub: 2, offset: 0x9000, size: 0x5000 },
  { name: 'otadata', type: 1, sub: 0, offset: 0xe000, size: 0x2000 },
  { name: 'app0', type: 0, sub: 16, offset: 0x10000, size: 0x140000 },
  { name: 'app1', type: 0, sub: 17, offset: 0x150000, size: 0x140000 },
  { name: 'spiffs', type: 1, sub: 130, offset: 0x290000, size: 0x160000 },
  { name: 'coredump', type: 1, sub: 3, offset: 0x3f0000, size: 0x10000 },
]
export function describe({ type, sub }) {
  if (type === 0)
    return sub >= 16 && sub < 32
      ? '应用程序槽位，能放一份可启动的程序。仅凭分区表看不出当前运行的是哪一份。'
      : '应用程序所在的区域。表里记录了预留空间，实际程序可能小得多。'
  if (type !== 1) return '其他类型的分区，请查看生成这份分区表的项目说明。'
  return (
    {
      0: '启动时选择应用槽位所需的记录。这里保存的是选择信息，程序本身在应用分区。',
      2: '断电后仍能保留的小块配置，例如用户偏好或网络设置。可能含有隐私信息。',
      3: '发生崩溃时可用来保留调试记录。预留这块空间不代表发生过崩溃。',
      129: '为 FAT 文件系统预留的数据空间。',
      130: '文件系统数据区。实际用的是 SPIFFS 还是其他格式，还要对照固件。',
      131: '为 LittleFS 文件系统预留的数据空间。',
    }[sub] || '数据分区，具体用途由程序决定。'
  )
}
export const hex = (n) => '0x' + n.toString(16).toUpperCase().padStart(4, '0')
export function parseTable(bytes, capacity = 0x100000000) {
  if (!(bytes instanceof Uint8Array) || ![3072, 4096].includes(bytes.length)) throw Error('size')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const rows = []
  let verified = false,
    end = false
  for (let i = 0; i < 3072; i += 32) {
    const magic = view.getUint16(i, true)
    if (magic === 0xffff && bytes.subarray(i, i + 32).every((x) => x === 255)) {
      // A gap followed by another entry is not an old, checksum-free table.
      if (!bytes.subarray(i + 32, 3072).every((n) => n === 255)) throw Error('table')
      end = true
      break
    }
    if (magic === 0xebeb) {
      if (
        !bytes.subarray(i + 2, i + 16).every((x) => x === 255) ||
        !md5(bytes.subarray(0, i)).every((n, j) => n === bytes[i + 16 + j])
      )
        throw Error('checksum')
      verified = true
      end = true
      if (!bytes.subarray(i + 32, 3072).every((n) => n === 255)) throw Error('table')
      break
    }
    if (magic !== 0x50aa) throw Error('table')
    const type = bytes[i + 2],
      sub = bytes[i + 3],
      offset = view.getUint32(i + 4, true),
      size = view.getUint32(i + 8, true)
    if (
      !size ||
      offset < start + 4096 ||
      offset % 4096 ||
      offset + size > capacity ||
      rows.some((r) => offset < r.offset + r.size && r.offset < offset + size)
    )
      throw Error('bounds')
    const name = new TextDecoder()
      .decode(bytes.subarray(i + 12, i + 28))
      .split('\0')[0]
      .replace(/[^\x20-\x7e]/g, '?')
    rows.push({ name: name || '未命名', type, sub, offset, size })
  }
  if (!rows.length || !end) throw Error('table')
  return { rows: rows.sort((a, b) => a.offset - b.offset), verified }
}

// Restrict this view to the same classic board geometry as the firmware lessons.
export function parseDeviceTable(bytes, capacity) {
  const table = parseTable(bytes, capacity)
  if (table.rows.some((r) => r.type === 0 && (r.offset % 65536 || r.size % 4096)))
    throw Error('alignment')
  return table
}

// No Flash writes. Only the explicit maintenance action enters the ROM loader.
// Never return a partial image on cancellation, failed reads or disconnection.
export async function inspectBoard(
  port,
  tool,
  { backup = false, signal, progress = () => {} } = {},
) {
  const transport = new tool.Transport(port, false)
  const loader = new tool.ESPLoader({
    transport,
    baudrate: 115200,
    terminal: { clean() {}, write() {}, writeLine() {} },
  })
  let reset = false
  try {
    signal?.throwIfAborted()
    progress('正在复位并识别芯片…')
    await loader.detectChip('default_reset', 3)
    signal?.throwIfAborted()
    if (loader.secureDownloadMode) throw Error('protected')
    if (loader.chip?.CHIP_NAME !== 'ESP32') throw Error('unsupported')
    reset = true
    const model = await loader.chip.getChipDescription(loader)
    signal?.throwIfAborted()
    progress('正在 RAM 中启动临时读取程序…')
    await loader.runStub()
    if (!loader.IS_STUB) throw Error('stub')
    signal?.throwIfAborted()
    const size = await loader.detectFlashSize()
    signal?.throwIfAborted()
    const capacity = size && loader.flashSizeBytes(size)
    if (![1, 2, 4, 8, 16].includes(capacity / 1048576)) throw Error('capacity')
    progress('正在读取分区表…')
    const bytes = await loader.readFlash(start, 4096)
    signal?.throwIfAborted()
    // A 3072-byte file is valid on disk, but a 3072-byte read here is truncated.
    if (bytes.length !== 4096) throw Error('short')
    const table = parseDeviceTable(bytes, capacity)
    let image = null
    if (backup) {
      if (!table.verified) throw Error('unverified')
      image = new Uint8Array(capacity)
      for (let pos = 0; pos < capacity; pos += 65536) {
        signal?.throwIfAborted()
        progress('正在备份，请保持连接', pos / capacity)
        signal?.throwIfAborted()
        const slice = await loader.readFlash(pos, 65536)
        signal?.throwIfAborted()
        if (slice.length !== 65536) throw Error('short')
        image.set(slice, pos)
      }
      if (!bytes.every((n, i) => image[start + i] === n)) throw Error('changed')
    }
    signal?.throwIfAborted()
    return { ...table, bytes, model, capacity, image }
  } finally {
    try {
      if (reset) await loader.after('hard_reset', false)
    } finally {
      await transport.disconnect()
    }
  }
}
