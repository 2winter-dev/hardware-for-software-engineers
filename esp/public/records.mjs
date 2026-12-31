// Read only the source data from a white-card book. Never feed it to the receiver.
import { groupAt, marks, MeasurementBook, demoMeasurements } from './bench.mjs'
import { parseRecord } from './trace.mjs'
import { plain } from './serial.mjs'

export const limit = 128 * 1024
const sources = ['模拟', '真机', '粘贴']

// The original (v0.20) format has no explicit schema version. Keep reading it.
export function readBook(text) {
  if (
    typeof text !== 'string' ||
    text.length > limit ||
    new TextEncoder().encode(text).length > limit
  )
    throw Error('记录不能超过 128 KiB。')
  let doc
  try {
    doc = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw Error('读不出 JSON。请用白卡采集下载的原文件。')
  }
  if (
    doc?.experiment !== '白卡往返' ||
    doc.units !== 'mm' ||
    !Array.isArray(doc.groups) ||
    doc.groups.length > marks.length ||
    !Object.hasOwn(doc, 'partial')
  )
    throw Error('请打开以毫米为单位的白卡往返记录。')
  const book = new MeasurementBook()
  const checkRows = (rows) => {
    // Serial lines are split on LF, while a pasted CR or CRLF is normalized to LF.
    if (
      !Array.isArray(rows) ||
      rows.some((s) => typeof s !== 'string' || s.length > 1024 || s.includes('\n'))
    )
      throw Error('每行需为单行文本，最多 1024 个字符。')
  }
  const source = (doc.groups[0] ?? doc.partial)?.source
  if (!sources.includes(source)) throw Error('没有记录，或来源不明。')
  for (const [i, g] of doc.groups.entries()) {
    if (g?.ref !== marks[i] || g.source !== source)
      throw Error('请检查第 ' + (i + 1) + ' 组的位置与来源。应按 150、300、150 mm 排列，来源相同。')
    checkRows(g.lines)
    if (g.lines.length !== 5) throw Error('已完成的每一组都要保留五行。')
    book.groups.push(groupAt(i, g.lines, source))
  }
  const p = doc.partial
  if (p !== null) {
    checkRows(p?.rows)
    if (
      book.groups.length >= marks.length ||
      p.source !== source ||
      p.rows.length >= 5 ||
      ('interrupted' in p && typeof p.interrupted !== 'boolean')
    )
      throw Error('未完成的一组只能放在最后，最多四行。')
    book.pending = { source, rows: [...p.rows], interrupted: !!p.interrupted }
  }
  return book
}

export function pairExample() {
  // Median closer to the mark and readings closer to each other are different claims.
  const steady = [
    [155, 156, 155, 154, 155],
    [302, 299, 301, 300, 298],
    [155, 155, 156, 154, 155],
  ]
  return [demoMeasurements, steady.map((group) => group.map((n) => 'OK mm=' + n))].map((rows) => {
    const book = new MeasurementBook()
    book.groups = rows.map((lines, i) => groupAt(i, lines, '模拟'))
    return book
  })
}

export function verdict(s) {
  const [kind, n] = parseRecord(13, plain(s))
  if (kind === 'ok') return n >= 50 && n <= 1000 ? '有效' : '超出练习范围'
  return {
    timeout: '超时或总线报错',
    out: '越界',
    wire: '总线初始化失败',
    init: '测距模块初始化失败',
    ready: '初始化',
    empty: '空行',
    hidden: '未识别',
  }[kind]
}
export function displayLine(s) {
  return plain(s).replace(/[\u0085\u2028\u2029]/g, ' ')
}

export function reportCSV(books) {
  const lines = [
    [
      '轮次',
      '来源',
      '组次',
      '参考值 mm',
      '行号',
      '状态',
      '读数 mm',
      '计入统计',
      '有效条数',
      '中位数 mm',
      '偏差 mm',
      '跨度 mm',
      '日志（显示文本）',
    ],
  ]
  books.forEach((book, slot) => {
    if (!book) return
    const round = ['A', 'B'][slot]
    book.groups.forEach((g, i) =>
      g.lines.forEach((s, j) => {
        // The only arbitrary field is forced to start with a fixed, nonformula prefix.
        lines.push([
          round,
          g.source,
          i + 1,
          g.ref,
          j + 1,
          verdict(s),
          g.points[j],
          g.boundary ? '跨初始化，整组排除' : g.points[j] == null ? '否' : '是',
          g.valid,
          g.median,
          g.delta,
          g.span,
          '日志 ' + displayLine(s),
        ])
      }),
    )
    const part = book.pending
    if (!part) return
    const i = book.groups.length
    if (!part.rows.length)
      lines.push([
        round,
        part.source,
        i + 1,
        marks[i],
        null,
        '未收到记录',
        null,
        '未收满',
        null,
        null,
        null,
        null,
        null,
      ])
    part.rows.forEach((s, j) =>
      lines.push([
        round,
        part.source,
        i + 1,
        marks[i],
        j + 1,
        verdict(s),
        null,
        part.interrupted ? '已中断' : '未收满',
        null,
        null,
        null,
        null,
        '日志 ' + displayLine(s),
      ]),
    )
  })
  return (
    '\uFEFF' +
    lines
      .map((row) =>
        row
          .map((v) => (typeof v === 'string' ? '"' + v.replaceAll('"', '""') + '"' : (v ?? '')))
          .join(','),
      )
      .join('\r\n') +
    '\r\n'
  )
}
