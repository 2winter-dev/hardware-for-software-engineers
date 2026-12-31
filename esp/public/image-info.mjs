// Classic ESP32, standard unsigned ESP-IDF application images only.
// https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/firmware-image-format.html
// https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/app_image_format.html
import { digest, rounded } from './flash-model.mjs'
import { hex, parseTable } from './partitions.mjs'

export const limit = 16 * 1024 * 1024
const chips = new Map([
  [0, 'ESP32'],
  [2, 'ESP32-S2'],
  [5, 'ESP32-C3'],
  [9, 'ESP32-S3'],
  [12, 'ESP32-C2'],
  [13, 'ESP32-C6'],
  [16, 'ESP32-H2'],
  [18, 'ESP32-P4'],
  [20, 'ESP32-C61'],
  [23, 'ESP32-C5'],
])
export class ImageError extends Error {}
function fail(text) {
  throw new ImageError(text)
}
export async function imageInfo(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length > limit)
    fail('只支持不超过 16 MiB 的单独应用文件。')
  if (bytes.length < 24) fail('文件太短，连 24 字节的镜像头都没有读全。请重新导出。')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const u32 = (offset) => view.getUint32(offset, true)
  if (view.getUint16(0, true) === 0x50aa)
    fail('开头像分区表。请先选应用程序 .ino.bin，之后再配对 .partitions.bin。')
  if (bytes[0] !== 0xe9)
    fail('开头没有应用镜像标记 0xE9。请检查是否选了合并镜像、整片备份或启动选择记录。')
  const chipId = view.getUint16(12, true)
  if (chipId !== 0)
    fail(
      '文件标注的目标是 ' +
        (chips.get(chipId) || '芯片编号 ' + hex(chipId)) +
        '。本练习只检查经典 ESP32。请回到编译设置核对目标芯片。',
    )
  const count = bytes[1]
  if (!count || count > 16) fail('镜像头里的段数不在 1～16 之间。请检查编译产物。')
  if (bytes[23] > 1) fail('无法识别镜像头中的摘要标记。')
  let cursor = 24,
    checksum = 0xef
  const segments = []
  for (let i = 0; i < count; i++) {
    if (cursor + 8 > bytes.length) fail('第 ' + (i + 1) + ' 段的说明不完整。请检查文件是否被截断。')
    const memory = u32(cursor),
      size = u32(cursor + 4)
    cursor += 8
    if (size % 4 || memory + size > 2 ** 32)
      fail('第 ' + (i + 1) + ' 段的长度或地址异常。请核对镜像格式。')
    if (cursor + size > bytes.length) fail('第 ' + (i + 1) + ' 段数据不完整。请重新导出应用文件。')
    segments.push({ memory, size, offset: cursor })
    for (let j = cursor; j < cursor + size; j++) checksum ^= bytes[j]
    cursor += size
  }
  const end = Math.ceil((cursor + 1) / 16) * 16
  const hashed = bytes[23] === 1
  const expected = end + (hashed ? 32 : 0)
  if (bytes.length < expected) fail('文件末尾不完整，校验字节或摘要缺失。请重新导出。')
  if (bytes.length > expected)
    fail('镜像后面还有额外内容。签名、合并或额外填充的文件不在本练习范围内。')
  if (bytes.subarray(cursor, end - 1).some((v) => v !== 0))
    fail('末尾填充与标准格式不同。请确认这是单独导出的应用。')
  if (checksum !== bytes[end - 1]) fail('数据段的校验字节不一致。请用同一次编译的原文件重试。')
  if (hashed) {
    const saved = Array.from(bytes.subarray(end), (b) => b.toString(16).padStart(2, '0')).join('')
    if ((await digest(bytes.subarray(0, end))) !== saved)
      fail('镜像附带的 SHA-256 摘要不一致。请重新复制或编译。')
  }
  if (segments[0].size < 256 || u32(32) !== 0xabcd5432)
    fail(
      '找到了镜像头，但没找到本练习要求的应用描述。可能选了引导程序 .bootloader.bin，请改选 .ino.bin。',
    )
  return {
    elf: embeddedElf(bytes),
    size: bytes.length,
    segments,
    chip: chips.get(chipId),
    entry: u32(4),
    hashed,
    footer: bytes.length - cursor,
    sha256: await digest(bytes),
  }
}

export function slotsFrom(bytes) {
  let result
  try {
    result = parseTable(bytes, limit)
  } catch {
    fail('无法核对分区表。请选择同一次编译的 .partitions.bin，检查长度、校验和与分区范围。')
  }
  if (!result.verified) fail('分区表没有附带校验和。本工具不据此计算可用空间。')
  return appSlots(result.rows)
}

export function appSlots(rows) {
  const slots = rows.filter(
    (r) => r.type === 0 && (r.sub === 0 || r.sub === 32 || (r.sub >= 16 && r.sub <= 31)),
  )
  if (!slots.length) fail('这份表中没有可识别的应用分区。请检查分区方案。')
  if (slots.some((r) => r.offset % 65536 || r.size % 4096))
    fail('本练习要求应用起点按 64 KiB 对齐，大小为 4 KiB 的整数倍。')
  return slots
}
export function usage(bytes, space) {
  const used = rounded(bytes)
  return { used, spare: space - used, fits: used <= space, padding: used - bytes }
}

// ESP-IDF v5.5 esp_app_desc_t.app_elf_sha256 starts 144 bytes into the
// descriptor at file offset 32. Only call after validating the app layout.
export function embeddedElf(bytes) {
  const field = bytes.subarray(32 + 144, 32 + 144 + 32)
  if (field.length !== 32 || field.every((v) => v === 0) || field.every((v) => v === 255))
    return null
  return Array.from(field, (b) => b.toString(16).padStart(2, '0')).join('')
}
