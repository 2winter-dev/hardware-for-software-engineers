import { hex } from './partitions.mjs'

// Discard unrelated boot text. Never let two conflicting reports look like one.
export function readReports(text) {
  if (!text.trim()) return { error: '还没有记录。请粘贴从 RUN 开始的完整一行。' }
  if (text.length > 16384) return { error: '请只保留这次实验的几行记录，最多 16384 个字符。' }
  let found = null
  for (const [index, raw] of text.split(/\r\n?|\n/).entries()) {
    const line = raw.trim()
    if (!/^RUN(?:\s|$)/.test(line)) {
      if (/RUN\s+(elf\s*=|unavailable\b)/i.test(line)) {
        return {
          error:
            '第 ' +
            (index + 1) +
            ' 行的 RUN 前面还有其他文字。请关闭串口监视器的时间戳，只粘贴从 RUN 开始的完整记录。',
        }
      }
      continue
    }
    const m = /^RUN elf=([0-9a-fA-F]{64}) slot=0x([0-9a-fA-F]{1,8})$/.exec(line)
    if (!m)
      return { error: 'RUN 行不完整或格式不同。请保留 64 位十六进制摘要和 slot 地址，别加时间戳。' }
    const elf = m[1].toLowerCase(),
      offset = parseInt(m[2], 16)
    if (/^0{64}$|^f{64}$/.test(elf)) return { error: '板上报告的摘要是空值，无法核对构建。' }
    if (!offset || offset % 65536 || offset >= 0x1000000)
      return { error: '这个分区起点不在本练习的经典 ESP32 布局范围内。' }
    if (found && (found.elf !== elf || found.offset !== offset))
      return {
        error:
          '第 ' +
          (index + 1) +
          ' 行和前面报告了不同的构建或分区。先保留原日志，确认端口，再重新采集一次。',
      }
    found = { elf, offset }
  }
  return (
    found || {
      error: '没找到 RUN 行。普通 HB 心跳只带版本名，请用 BuildProbe 或加入同样的报告代码。',
    }
  )
}

export function compareRun(elf, slot, reported) {
  if (!elf) return { error: '应用文件没有可用的 ELF 摘要，无法判断构建是否一致。' }
  if (reported.error) return reported
  const build = elf === reported.elf
  const place = slot ? reported.offset === slot.offset : null
  const title = !build
    ? '构建摘要不同，' +
      (place === false ? '分区起点也不同' : place === null ? '分区待核对' : '分区起点相同')
    : place === false
      ? '摘要相同，分区起点不同'
      : place === null
        ? '摘要相同，分区待核对'
        : '构建摘要和分区起点都相同'
  const advice = !build
    ? '先核对文件和串口记录是不是同一次编译、同一块板的。重新编译后，即使程序名没变，摘要也可能不同。'
    : place === false
      ? '程序报告的位置是 ' +
        hex(reported.offset) +
        '。先核对所选分区和分区表，不要因为位置不同就重刷。'
      : place === null
        ? '请配对同一次编译的分区表，选择能容纳应用的分区，再核对起点。'
        : '这条记录与文件中的构建标识及所选位置相符。接下来还要检查端口、采集时间和程序实际表现。'
  return { build, place, title, advice }
}
