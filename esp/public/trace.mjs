// Never copy arbitrary device text into files intended for a coding assistant.
// Only these fixed event types and bounded integer fields may leave the view.
export const expectedFor = (build) => (build === 'hb-v2' ? 'hb-v2' : 'hb-v1')
export function parseRecord(ch, s, expectedBuild) {
  const text = s.trim()
  if (!text) return ['empty']
  if (ch === 11) {
    if (text === 'Hello, ESP32!' || text === 'Hello, Bichon!') return ['hello']
    const m = /^cycle=(\d{1,10})$/.exec(text)
    if (m && +m[1] < 2 ** 32) return ['cycle', +m[1]]
  }
  if (ch === 13) {
    if (text === 'READY interval_ms=50') return ['ready']
    if (text === 'ERROR Wire.begin') return ['wire']
    if (text === 'ERROR tof.init: check 0x29') return ['init']
    if (text === 'ERROR timeout or I2C') return ['timeout']
    const m = /^(OK|OUT) (?:mm=)?(\d{1,5})$/.exec(text)
    if (m && +m[2] <= 65535) return [m[1] === 'OK' ? 'ok' : 'out', +m[2]]
  }
  if (ch === 18) {
    const m = /^HB (\S+) (\d{1,10}) (\d{1,10})$/.exec(text)
    if (m && +m[2] < 2 ** 32 && +m[3] < 2 ** 32)
      return [m[1] === expectedFor(expectedBuild) ? 'hb' : 'other', +m[2], +m[3]]
  }
  return ['hidden']
}
export const sources = { demo: '书中示例', paste: '粘贴记录', usb: '串口接收' }
export const unit = { 11: '计数', 13: '距离 / mm', 18: '间隔 / ms' }
export const rule = {
  11: '检查 cycle 是否逐次加一（4294967295 后回到 0），留意中途再次出现的开机问候。日志不能证明灯实际亮过。',
  13: '只把 OK 且在 50～1000 mm 内的读数计入统计。无效读数不补零。换位置后需重新选段。',
  18: '至少 10 帧，序号逐次加一，每段 475～525 ms。按板上时间计算，计数器是 32 位无符号数。',
}
export function snapshot(ch, mode, lines, offset, build) {
  const expectedBuild = expectedFor(mode === 'demo' ? 'hb-v1' : build)
  return {
    ...(ch === 18 ? { format: 2, expectedBuild } : { format: 1 }),
    chapter: ch,
    source: mode,
    first: offset + 1,
    rows: lines.map((line) => parseRecord(ch, line, expectedBuild)),
  }
}
export function sliceOf(record, a, b) {
  return { ...record, first: record.first + a, rows: record.rows.slice(a, b + 1) }
}
export function analyze({ first, rows, chapter, expectedBuild }) {
  let prev = null,
    hidden = 0,
    frames = 0
  const values = [],
    alerts = []
  const points = rows.map(([kind, a, b], i) => {
    const line = first + i
    const why = []
    const previousIndex = prev?.index
    let n = null,
      caption = ''
    switch (kind) {
      case 'hello':
        caption = '开机问候'
        if (prev) why.push('中途出现开机问候')
        prev = null
        break
      case 'cycle':
        n = a
        caption = 'cycle=' + a
        if (prev && (a - prev.a) >>> 0 !== 1) why.push('计数 ' + prev.a + ' → ' + a + ' 不连续')
        prev = { a, index: i }
        break
      case 'ready':
        caption = '初始化完成'
        break
      case 'wire':
        why.push('总线初始化失败')
        break
      case 'init':
        why.push('测距模块初始化失败')
        break
      case 'timeout':
        why.push('等待超时或 I²C 报错')
        break
      case 'ok':
      case 'out':
        if (kind === 'out' || a < 50 || a > 1000) why.push('未采用的读数 ' + a + ' mm')
        else {
          n = a
          caption = a + ' mm'
        }
        break
      case 'hb':
      case 'other':
        frames++
        caption = '序号 ' + a + ' · ' + b + ' ms'
        if (kind === 'other') {
          why.push('版本与 ' + expectedFor(expectedBuild) + ' 不符')
          hidden++
        }
        if (prev) {
          n = (b - prev.b) >>> 0
          if (Math.abs(n - 500) <= 25) caption += ' · 间隔 ' + n + ' ms'
          if ((a - prev.a) >>> 0 !== 1) why.push('序号 ' + prev.a + ' → ' + a + ' 不连续')
          if (Math.abs(n - 500) > 25) why.push('间隔 ' + n + ' ms 超出范围')
        }
        prev = { a, b, index: i }
        break
      case 'hidden':
        hidden++
        why.push('格式不符，原文已隐藏')
        break
      case 'empty':
        caption = '空行'
        break
    }
    if (n !== null) values.push(n)
    if (why.length) {
      // Carry the earlier measurement into the selection even across blank lines.
      const compare = ['cycle', 'hello', 'hb', 'other'].includes(kind)
      const from = Math.max(0, Math.min(i - 2, compare ? previousIndex ?? i : i))
      alerts.push({ line, from, reason: why.join('，') })
    }
    return { line, n, bad: why.length > 0, caption: [caption, ...why].filter(Boolean).join(' · ') }
  })
  const stats = []
  if (chapter === 18) stats.push(frames + ' 帧')
  if (values.length) {
    const ordered = [...values].sort((a, b) => a - b),
      j = ordered.length
    if (chapter === 13)
      stats.push(
        '有效 ' + j + ' 次',
        '中位数 ' + (ordered[(j - 1) >> 1] + ordered[j >> 1]) / 2 + ' mm',
      )
    if (chapter === 11) stats.push(j + ' 次报数')
    if (chapter === 18)
      stats.push('平均 ' + +(values.reduce((s, n) => s + n, 0) / j).toFixed(1) + ' ms')
    stats.push('最小 ' + ordered[0] + ' · 最大 ' + ordered.at(-1))
  }
  const note =
    chapter === 18 && frames < 10
      ? '选段不足 10 帧，还不能验收。'
      : !values.length
        ? '这段还没有可比较的数值。'
        : chapter === 11 && values.length < 2
          ? '只有一次计数，还不能判断连续性。'
          : ''
  return { points, stats, alerts, hidden, note, frames }
}

export function taskText(record) {
  const { first, rows, source, chapter } = record
  const { stats, alerts, hidden, note } = analyze(record)
  const evidence = rows.map((r, i) => 'L' + (first + i) + ' ' + r.join(' ')).join('\n')
  const request = {
    11: '对照 setup() 和 loop()，指出哪些证据支持晚开窗口或中途重启。再给一条能区分两者的复测建议。',
    13: '列出排除的行，算出其余读数的中位数。如果白卡移动过，说明还缺什么条件才能比较。',
    18: '分别核对版本、序号和每一段间隔。分清缺记录和板子停顿，说明目前能确认到哪一步。',
  }[chapter]
  return (
    `# 比熊工坊 · 第 ${chapter} 章排查任务

请只读分析以下已整理的观察记录。不要连接设备、调用网络、修改文件或刷写固件。
${request}
先列观察事实并引用原行号，再写可能原因和一项最小复测。请指出证据不足的地方，不要虚构测试结果。

来源为${sources[source]}，选取第 ${first}～${first + rows.length - 1} 行。只代表这个片段。${source === 'demo' ? '这是模拟记录，不能作为实物验收结果。' : ''}
${chapter === 18 ? '预期 ' + expectedFor(record.expectedBuild) + '，' : ''}${rule[chapter]}
${{ 11: 'hello 表示开机问候，cycle 后是计数。', 13: 'ok 和 out 后是毫米数。ready 表示初始化完成，wire 和 init 表示初始化报错。timeout 可能是等数据超时，也可能是最近一次 I²C 发送失败。', 18: 'hb 表示预期版本，other 表示其他版本，后两列为序号和板上毫秒数。' }[chapter]}
hidden 表示未识别的行，empty 表示空行。已遮去原文或版本名的行数为 ${hidden}。

${evidence}

请独立复算后再核对页面给出的结果。
${stats.join('，')}
${alerts.length ? alerts.map((e) => 'L' + e.line + ' ' + e.reason).join('\n') : '这段没有触发逐行异常规则。'}
${note}`.trim() + '\n'
  )
}
