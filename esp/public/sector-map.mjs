import { blockSize, sector } from './flash-model.mjs'
import { hex } from './partitions.mjs'

const perPage = 128
const range = (start, size) => hex(start) + ' ～ ' + hex(start + size - 1)
const fmt = (n) => n.toLocaleString('zh-CN')

// The only HTML is the fixed control layout. Partition names are untrusted text.
export function sectorMap(host, scan, caption, hint) {
  const { cells, changed, total, blocks, mask } = scan
  host.innerHTML = `
  <div class="mapTop"><h3>闪存差异图</h3><span class="mapCaption"></span></div>
  <p class="mapCount"></p>
  <p class="mapHint"></p>
  <div class="mapControls">
    <button class="previous">上一处差异</button><button class="nextChange">下一处差异</button>
    <form><input aria-label="十六进制地址" placeholder="如 0x10000" spellcheck="false" autocomplete="off" maxlength="12"><button>跳到地址</button></form>
  </div>
  <p class="mapError" role="alert" hidden></p>
  <div class="mapBody">
    <div class="mapLeft">
      <div class="mapTop"><strong>每格 4096 字节</strong><span class="key"><i></i>相同<i class="different"></i>有差异</span></div>
      <div class="sectorGrid" role="group" aria-label="扇区分布，用方向键选择，按页翻看其他地址"></div>
      <div class="pages"><button class="backPage" aria-label="上一页">←</button><span class="mapPage"></span><button class="forwardPage" aria-label="下一页">→</button></div>
    </div>
    <div class="mapZoom">
      <strong class="partName"></strong>
      <p class="span"></p>
      <div class="mapTop"><span class="scaleText"></span><button class="zoomBack">返回扇区</button></div>
      <div class="microGrid" role="group" aria-label="放大图，橙色格内有差异"></div>
      <p class="detailCount" role="status"></p>
    </div>
  </div>
  <p class="mapFoot">地址从左到右、从上到下递增。选一个扇区，再点放大图中的小格，就能逐字节看哪些位置变了。图里不显示原始数据。</p>`
  const el = (name) => host.querySelector('.' + name)
  const grid = el('sectorGrid'),
    input = host.querySelector('input')
  el('mapCaption').textContent = caption
  el('mapCount').textContent = total
    ? `${fmt(cells.length)} 个扇区中，${fmt(changed.length)} 个有差异，共 ${fmt(total)} 个字节不同。`
    : '全部 ' + fmt(cells.length) + ' 个扇区逐字节一致。'
  el('mapHint').textContent = hint
  el('previous').hidden = changed.length < 2
  if (changed.length === 1) el('nextChange').textContent = '放大到差异位置'
  if (!changed.length) el('nextChange').textContent = '没有差异'
  function firstChange(start) {
    for (let i = start; i < start + blockSize; i++) if (mask[i >>> 3] & (1 << (i & 7))) return i
    return start
  }
  function keyboardGrid(grid, move) {
    grid.onkeydown = (e) => {
      const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
      const delta = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowUp: -columns,
        ArrowDown: columns,
        PageUp: -perPage,
        PageDown: perPage,
      }[e.key]
      if (!Number.isInteger(delta)) return
      e.preventDefault()
      move(delta)
    }
  }
  let current = 0,
    page = -1
  function show(index, address, keyboard = false) {
    if (index < 0 || index >= cells.length) return
    el('nextChange').disabled = !changed.length
    current = index
    const cell = cells[index],
      p = Math.floor(index / perPage),
      base = p * perPage
    el('mapError').hidden = true
    if (p !== page) {
      page = p
      el('backPage').disabled = p === 0
      el('forwardPage').disabled = base + perPage >= cells.length
      el('mapPage').textContent =
        p +
        1 +
        ' / ' +
        Math.ceil(cells.length / perPage) +
        ' · ' +
        range(base * sector, perPage * sector)
      grid.replaceChildren(
        ...cells.slice(base, base + perPage).map(({ offset, label, count }, i) => {
          const b = document.createElement('button')
          b.classList.toggle('different', !!count)
          b.title = hex(offset) + ' · ' + label + ' · ' + count + ' 字节不同'
          b.setAttribute('aria-label', b.title)
          b.onclick = () => show(base + i)
          return b
        }),
      )
    }
    Array.from(grid.children).forEach((btn, i) => {
      const selected = base + i === index
      btn.setAttribute('aria-pressed', selected)
      btn.tabIndex = selected ? 0 : -1
    })
    if (keyboard) grid.children[index - base].focus({ preventScroll: true })
    el('partName').textContent = cell.label
    const micro = el('microGrid')
    const sentence = cell.count
      ? '本扇区有 ' +
        cell.count +
        ' 个字节不同。' +
        (cell.count === 1
          ? '位置在 ' + hex(cell.first)
          : '首处在 ' + hex(cell.first) + '，末处在 ' + hex(cell.last)) +
        '。'
      : '本扇区的 4096 个字节全部相同。'
    function zoom(block, focusAddress, focus = false) {
      const single = block !== null
      const origin = single ? block : cell.offset
      const step = single ? 1 : blockSize
      const countAt = (n) => (single ? (mask[n >>> 3] >>> (n & 7)) & 1 : blocks[n / blockSize])
      el('zoomBack').hidden = !single
      el('zoomBack').onclick = () => zoom(null, block, true)
      el('span').textContent = range(origin, 64 * step)
      el('scaleText').textContent = single ? '每格 1 字节' : '每格 64 字节'
      let pos = Math.floor((focusAddress - origin) / step)
      function mark(i) {
        if (i < 0 || i >= 64) return
        pos = i
        Array.from(micro.children).forEach((b, k) => {
          b.tabIndex = k === i ? 0 : -1
          b.classList.toggle('target', i === k)
        })
        if (single)
          el('detailCount').textContent =
            hex(origin + i) +
            (countAt(origin + i) ? ' 这个字节不同。' : ' 这个字节相同。') +
            '这 64 个字节中有 ' +
            blocks[origin / blockSize] +
            ' 个不同。'
        else el('detailCount').textContent = sentence
      }
      micro.replaceChildren(
        ...Array.from({ length: 64 }, (_, i) => {
          const b = document.createElement('button'),
            start = origin + i * step
          const count = countAt(start)
          b.classList.toggle('different', !!count)
          b.title = single
            ? hex(start) + (count ? ' · 不同' : ' · 相同')
            : range(start, step) + ' · ' + count + ' 字节不同，点开放大'
          b.setAttribute('aria-label', b.title)
          b.onclick = () => (single ? mark(i) : zoom(start, firstChange(start), true))
          return b
        }),
      )
      mark(pos)
      if (focus) micro.children[pos].focus({ preventScroll: true })
      keyboardGrid(micro, (delta) => {
        mark(pos + delta)
        micro.children[pos].focus({ preventScroll: true })
      })
    }
    zoom(
      address === undefined ? null : address - (address % blockSize),
      address ?? cell.first ?? cell.offset,
    )
  }
  el('nextChange').onclick = () => {
    const i = changed.find((k) => k > current) ?? changed[0]
    show(i, changed.length === 1 ? cells[i].first : undefined)
  }
  el('previous').onclick = () => show(changed.findLast((i) => i < current) ?? changed.at(-1))
  el('backPage').onclick = () => show((page - 1) * perPage)
  el('forwardPage').onclick = () => show((page + 1) * perPage)
  keyboardGrid(grid, (delta) => show(current + delta, undefined, true))
  host.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    const raw = input.value.trim()
    const address = /^(?:0x)?[0-9a-f]{1,8}$/i.test(raw) ? parseInt(raw, 16) : NaN
    if (!Number.isInteger(address) || address >= cells.length * sector) {
      el('mapError').textContent =
        '请输入 ' + range(0, cells.length * sector) + ' 内的十六进制地址。'
      el('mapError').hidden = false
      return
    }
    show(Math.floor(address / sector), address)
  }
  show(changed[0] ?? 0)
}
