import { $ } from './common.mjs'
import { marks, signed } from './bench.mjs'
import { displayLine, limit, pairExample, readBook, reportCSV, verdict } from './records.mjs'

const tags = ['A', 'B']
const node = (tag, text = '') => {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}
const origin = (book) => (book.groups[0] ?? book.pending).source
const position = (i) => ['去 150', '到 300', '回 150'][i]

function bars(books) {
  const svg = $('spanPlot')
  const max = Math.max(1, ...books.flatMap((book) => book?.groups.map((g) => g.span ?? 0) ?? []))
  const alt = []
  // All SVG labels are constants or derived from validated numerical records.
  let art = '<text x="0" y="16">每组的跨度（mm）</text>'
  for (const [i] of marks.entries()) {
    const top = i * 46 + 34
    art += `<text x="0" y="${top + 13}">${position(i)}</text>`
    books.forEach((book, j) => {
      const g = book?.groups[i]
      const y = top + 18 * j
      const n = g?.span,
        length = ((n ?? 0) * 210) / max
      const value = n == null ? '—' : g.valid === 1 ? '0（单条）' : String(n)
      art += `<g class="round${j}"><text x="56" y="${y + 4}">${tags[j]}</text>
      <rect class="spanTrack" x="74" y="${y - 4}" width="210" height="8" rx="3"/>
      <rect x="74" y="${y - 4}" width="${length}" height="8" rx="3"/>
      <text x="357" y="${y + 4}" text-anchor="end">${value}</text></g>`
      alt.push(position(i) + ' ' + tags[j] + ' ' + value)
    })
  }
  svg.innerHTML = art
  svg.setAttribute('aria-label', '跨度，单位毫米。' + alt.join('。'))
}

function logs(book, j) {
  const box = node('div')
  if (!book) return box
  box.append(node('strong', tags[j] + ' · ' + origin(book)))
  for (const [i, g] of book.groups.entries()) {
    box.append(
      node('p', position(i) + ' mm' + (g.boundary ? ' · 含初始化标记，整组不计' : '')),
      node(
        'pre',
        g.lines.map((s, k) => k + 1 + '  ' + verdict(s) + '　' + displayLine(s)).join('\n'),
      ),
    )
  }
  if (book.pending) {
    const p = book.pending
    box.append(
      node(
        'p',
        position(book.groups.length) +
          ' mm · ' +
          (p.interrupted ? '已中断' : '未收满') +
          '，不计入统计',
      ),
      node(
        'pre',
        p.rows.map((s, k) => k + 1 + '  ' + verdict(s) + '　' + displayLine(s)).join('\n') ||
          '尚未收到记录',
      ),
    )
  }
  return box
}
function compare(books) {
  const [a, b] = books
  const table = node('table')
  table.createCaption().textContent = '从原始记录重算 · 距离单位 mm'
  const head = table.createTHead().insertRow()
  for (const title of ['位置', '轮次', '有效', '中位数', '偏差', '跨度'])
    head.append(node('th', title))
  const body = table.createTBody()
  for (const [i] of marks.entries()) {
    books.forEach((book, j) => {
      if (!book) return
      const row = body.insertRow()
      const g = book.groups[i]
      row.className = 'round' + j
      const cells = [
        position(i),
        tags[j],
        ...(g ? [g.valid + '/5', g.median, signed(g.delta), g.span] : ['—', '—', '—', '—']),
      ]
      cells.forEach((s, k) => row.append(node(k < 2 ? 'th' : 'td', s ?? '—')))
    })
  }
  $('compareTable').replaceChildren(table)
  const notes = []
  if (a && b) {
    if (origin(a) !== origin(b))
      notes.push('两轮来源不同。先对照计算方法，不能据此判断实物有什么变化。')
    const i = marks.findIndex((_, i) => [a, b].every((book) => book.groups[i]?.valid === 5))
    if (i !== -1) {
      const x = a.groups[i],
        y = b.groups[i]
      const near = Math.abs(y.delta) - Math.abs(x.delta)
      notes.push(
        '先看第 ' +
          (i + 1) +
          ' 组。B 的跨度比 A ' +
          (x.span === y.span
            ? '没变'
            : (x.span > y.span ? '小 ' : '大 ') + Math.abs(x.span - y.span) + ' mm') +
          '，中位数' +
          (near === 0
            ? '离参考值一样远'
            : (near < 0 ? '离参考值近了 ' : '离参考值远了 ') + Math.abs(near) + ' mm') +
          '。',
      )
    } else notes.push('还没有一对各含五条有效读数的组。先查两轮的原文和漏掉的行。')
  } else if (a || b) notes.push((a || b).summary() || '再放入另一轮，对比相同位置的读数。')
  if (books.some((book) => book?.pending || book?.groups.some((g) => g.valid !== 5)))
    notes.push('有些行没算进去。只有一条有效读数时，跨度虽然是零，也看不出波动。')
  $('roundNote').textContent = notes.join(' ')
  $('roundLogs').replaceChildren(...books.map(logs))
  bars(books)
}

export function setupRounds(current) {
  const books = [null, null]
  const titles = [],
    revisions = [0, 0]
  function render() {
    titles.forEach((el, i) => {
      const book = books[i]
      el.textContent =
        tags[i] +
        '　' +
        (book
          ? origin(book) +
            ' · ' +
            book.groups.length +
            '/3 组' +
            (book.pending ? ' · 另有 ' + book.pending.rows.length + '/5 行' : '')
          : '还没有记录')
      $('clearRound' + tags[i]).disabled = !book
    })
    $('roundResults').hidden = $('compareCsv').disabled = !books.some(Boolean)
    // Empty the logs even if both slots have just been cleared.
    compare(books)
  }
  const notify = (s) => {
    $('roundMessage').textContent = s
  }
  for (const [i, tag] of tags.entries()) {
    const block = node('div')
    const title = node('strong')
    titles.push(title)
    const file = node('input')
    file.type = 'file'
    file.id = 'roundFile' + tag
    file.accept = '.json,application/json'
    file.hidden = true
    const buttons = node('div')
    buttons.className = 'traceActions'
    const action = (id, text, run) => {
      const b = node('button', text)
      b.id = id + tag
      b.onclick = run
      buttons.append(b)
    }
    action('loadRound', '打开 JSON 到 ' + tag, () => file.click())
    file.onchange = async () => {
      const f = file.files[0]
      if (!f) return
      file.value = ''
      const revision = ++revisions[i]
      if (f.size > limit) return notify('文件超过 128 KiB，原来的记录没有改变。')
      let text
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(await f.arrayBuffer())
      } catch {
        if (revision === revisions[i]) notify('读不到 UTF-8 文本，原来的记录没有改变。')
        return
      }
      if (revision !== revisions[i]) return
      try {
        books[i] = readBook(text)
      } catch (e) {
        notify(e.message + ' ' + tag + ' 中原来的记录没有改变。')
        return
      }
      render()
      notify(tag + ' 已按原文重算。文件中的来源仅为标注，不能证明来自哪台设备。')
    }
    action('copyRound', '放入当前采集', () => {
      const book = current()
      if (!book.groups.length && !book.pending)
        return notify('请先在上方采一组，或直接打开以前下载的 JSON。')
      revisions[i]++
      books[i] = readBook(book.report())
      render()
      notify(tag + ' 已保留当前采集的副本。上方再采新数据时，这里不会跟着变。')
    })
    action('clearRound', '移除', () => {
      revisions[i]++
      books[i] = null
      render()
      notify('已移除 ' + tag + ' 的副本。上面的采集记录还在。')
    })
    block.append(title, buttons, file)
    $('roundSlots').append(block)
  }
  $('compareDemo').onclick = () => {
    if (books.some(Boolean) && !confirm('用两份模拟记录替换 A 和 B 的副本？上方采集表不变。'))
      return
    pairExample().forEach((book, i) => {
      books[i] = book
      revisions[i]++
    })
    render()
    notify(
      '看第一次放在 150 mm 的读数。A 里有一次 612 mm，B 却总在 155 mm 左右。哪一轮更稳，哪一轮的中位数更接近 150 mm？',
    )
  }
  $('compareCsv').onclick = () => {
    const a = node('a')
    a.download = 'esp32-white-card-comparison.csv'
    a.href = URL.createObjectURL(new Blob([reportCSV(books)], { type: 'text/csv;charset=utf-8' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2500)
  }
  render()
}
