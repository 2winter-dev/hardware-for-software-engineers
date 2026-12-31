/* 给软件工程师看的硬件入门小册子 — 阅读器脚本（无依赖）
   功能：阅读进度、移动端抽屉目录、四种底色切换、划线 / 笔记 / 收藏（localStorage）、图例动效开关。 */
(function () {
  'use strict';
  var root = document.documentElement, body = document.body;
  var page = body.dataset.page || 'index';
  var file = page + '.html';
  var TOC = /*__TOC__*/{};
  // Keep local storage and search index keys stable across editions.
  const online = !!document.querySelector('link[rel="canonical"]');
  const pageURL = href => online
    ? '/' + href.replace(/^index\.html|\.html(?=#|$)/, '') : href;
  var K = {
    theme: 'hwbook.theme', anim: 'hwbook.anim',
    marks: 'hwbook.marks.v1', bm: 'hwbook.bookmarks.v1'
  };
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  const $ = (s, el = document) => el.querySelector(s);
  const all = (s, el = document) => [...el.querySelectorAll(s)];
  const art = $('.chapter-body');
  /*__BACKUP__*/
  const searchRows = /*__SEARCH__*/[];
  const icon = name => '<svg class="ico" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  const home = page === 'index';
  const compact = matchMedia('(max-width: 1000px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const sb = $('#sidebar'), tg = $('#tocToggle');
  function drawer(on) {
    if (!sb) return;
    sb.classList.toggle('open', on);
    sb.inert = compact.matches && !on;
    tg.setAttribute('aria-expanded',on);
    $('#scrim').hidden = !on;
    if (on) $('.side-nav a[aria-current]')?.focus();
  }
  if (sb) {
    drawer(false);
    tg.onclick = () => drawer(!sb.classList.contains('open'));
    $('#scrim').onclick = () => drawer(false);
    compact.addEventListener('change', () => drawer(false));
    const here = $('.side-nav [aria-current]');
    if (here) sb.scrollTop = Math.max(0, here.offsetTop - 185);
    if (art && here) {
      const sub = document.createElement('div');
      sub.className = 'subnav';
      all('h2',art).forEach(h=>{
        const link = document.createElement('a');
        link.textContent = h.textContent; link.href='#'+h.id;
        link.onclick=()=>drawer(false);
        sub.append(link);
      });
      here.after(sub);
    }
  }
  const themeBtns = all('[data-th]');
  function setTheme(t) {
    if (!themeBtns.some(b=>b.dataset.th===t)) t='paper';
    root.dataset.theme=t;lsSet(K.theme,t);
    if (t!=='night') lsSet('hwbook.day',t);
    themeBtns.forEach(b=>b.setAttribute('aria-pressed', b.dataset.th===t));
    $('#night').setAttribute('aria-pressed', t==='night');
  }
  themeBtns.forEach(b=>b.onclick=()=>setTheme(b.dataset.th));
  setTheme(lsGet(K.theme,'paper'));
  $('#night').onclick=()=>setTheme(root.dataset.theme==='night'?lsGet('hwbook.day','paper'):'night');
  function setAnim(on) {
    root.classList.toggle('no-anim',!on);lsSet(K.anim,on?'1':'0');
    $('#tbAnim').textContent=on?'已开启':'已关闭';
    $('#tbAnim').setAttribute('aria-pressed',on);
  }
  setAnim(lsGet(K.anim,reduce.matches?'0':'1')==='1' && !reduce.matches);
  $('#tbAnim').onclick=()=>setAnim(root.classList.contains('no-anim'));
  reduce.addEventListener('change',()=>{if(reduce.matches)setAnim(false)});
  let size=Number(lsGet('hwbook.size',18))||18;
  function setSize(n){
    size=Math.max(15,Math.min(24,n));
    root.style.setProperty('--reading',size+'px'); $('#size').textContent=size;
    $('#smaller').disabled=size<=15;$('#larger').disabled=size>=24;
    lsSet('hwbook.size',size);
  }
  setSize(size);
  $('#smaller').onclick=()=>setSize(size-1);
  $('#larger').onclick=()=>setSize(size+1);
  $('#prefs').onclick=()=>$('#settings').showModal();
  all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  all('dialog').forEach(d=>d.addEventListener('click',ev=>{
    if(ev.target!==d) return;
    const r=d.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)d.close();
  }));
  const finder=$('#finder'), query=$('input',finder), results=$('#results');
  function normalize(text){
    return text.normalize('NFKC').toLowerCase().replace(/iic/g,'i2c').replace(/μ([afsh])/g,'u$1');
  }
  // Keep the original spelling in snippets; only search the folded copy.
  let searchIndex;
  function search(){
    const q=normalize(query.value.trim());
    if(!q){
      results.innerHTML='<div class="result-label">常用关键词</div>'+['电压','电阻','面包板','ESP32','I2C','PWM','舵机 抖动','串口 乱码','上电','Microduck'].map(t=>'<button>'+t+'</button>').join('');
      all('button',results).forEach(b=>b.onclick=()=>{query.value=b.textContent;search();query.focus()});
      return;
    }
    if(!searchIndex)searchIndex=searchRows.map(([href,title,txt])=>({
      href,title,txt,head:normalize(title),body:normalize(txt)
    }));
    const terms=[...new Set(q.split(/\s+/))];
    const hits=[];
    for(const {href,title,txt,head,body} of searchIndex){
      if(!terms.every(t=>head.includes(t)||body.includes(t)))continue;
      const score=(head===q?20:head.includes(q)?10:0)+terms.filter(t=>head.includes(t)).length;
      const label=TOC[href.split('#')[0]]||'';
      const at=Math.max(0,body.indexOf(terms.find(t=>body.includes(t)&&!head.includes(t))||terms[0]));
      const short=txt.slice(Math.max(0,at-24),at+Math.min(q.length,80)+55);
      // NFKC can change string length. Only mark ranges whose indices still match.
      const snippet=normalize(short);
      let snip=esc(short);
      if(snippet.length===short.length){
        const ranges=terms.map(t=>[snippet.indexOf(t),t.length]).filter(([p])=>p>=0).sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
        let prev=0;snip='';
        for(const [i,size] of ranges){
          if(i<prev)continue;
          snip+=esc(short.slice(prev,i))+'<mark>'+esc(short.slice(i,i+size))+'</mark>';prev=i+size;
        }
        snip+=esc(short.slice(prev));
      }
      hits.push({score,html:'<a href="'+esc(pageURL(href))+'"><small>'+esc(label)+'</small><b>'+esc(title)+'</b><span>'+(at>24?'…':'')+snip+'</span></a>'});
    }
    results.innerHTML='<div class="result-label">'+(hits.length?hits.length+' 处匹配':'没有匹配，试试把两个词用空格分开')+'</div>'+
      hits.sort((a,b)=>b.score-a.score).map(row=>row.html).join('');
    results.scrollTop=0;
  }
  function find(){finder.showModal();query.focus();query.select();search()}
  $('#find').onclick=find;query.oninput=search;
  results.onclick=e=>{if(e.target.closest('a'))finder.close()};
  finder.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target===query){e.preventDefault();$('a',results)?.click()}
    if(['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();const items=[query,...all('a,button',results)];
      items[Math.max(0,Math.min(items.length-1,items.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)))].focus();
    }
  });
  document.addEventListener('keydown', e=>{
    if(e.key==='Escape'){drawer(false);panel.hidden=true;pop.hidden=true;pop.dataset.mode=''}
    if(e.target.closest('input,textarea,select,dialog')||$('dialog[open]'))return;
    if(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key==='k')){e.preventDefault();find()}
  });
  if(home){
    const view=mode=>{
      $('#parts').classList.toggle('list',mode==='list');
      all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===mode));
      lsSet('hwbook.view',mode);
    };
    all('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
    view(lsGet('hwbook.view','grid'));
    function resume(){
    const last=lsGet('hwbook.last',null);
    if(last && /^ch\d+\.html$/.test(last.file) && TOC[last.file]){
      $('#start').href=pageURL(last.file)+(last.id?'#'+encodeURIComponent(last.id):'');
      $('#start').innerHTML='继续阅读 · 第 '+parseInt(last.file.slice(2))+' 章 '+icon('arrow');
    }
    }
    resume();addEventListener('pageshow',resume);
  }
  const anchors=all(home?'.hero,.home-section':'.chapter-body h2,.sim,.extra-lab');
  let activeId;
  function onScroll(){
    const h=root.scrollHeight-innerHeight;
    $('#progressBar').style.width=Math.min(100,100*scrollY/Math.max(1,h))+'%';
    let id='';
    for(const a of anchors) if(a.getBoundingClientRect().top<=Math.max(120,innerHeight*.22)) id=a.id;
    if(home && scrollY+h*0.001>=h)id=['labs','reference','updates'].includes(location.hash.slice(1))?location.hash.slice(1):'reference';
    if(id===activeId)return;
    activeId=id;
    all('.site-nav a').forEach(a=>a.classList.toggle('on',a.dataset.name===(home?(id||'top'):['lab','practice','instruments','projects','teardowns','museum'].includes(page)?'labs':page.startsWith('appendix')?'reference':['lab','charge-journey','tracker-lab','badge-lab','duck-lab'].includes(id)?'labs':'toc')));
    all('.subnav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+id));
    if(/^ch\d+$/.test(page)) lsSet('hwbook.last',{file,id});
  }
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('pageshow',onScroll);addEventListener('hashchange',onScroll);
  new ResizeObserver(onScroll).observe(body);
  onScroll();

  const safety=$('#appendix-d-9 + ol');
  if(safety){
    safety.classList.add('preflight');
    const checks=all('li',safety);
    const row=document.createElement('div');row.className='check-row';
    row.innerHTML='<output></output><button>重新检查</button>';
    safety.after(row);
    function count(){
      $('output',row).textContent='已核对 '+all('input:checked',safety).length+' / '+checks.length+' 项';
    }
    checks.forEach(li=>{
      const label=document.createElement('label');
      const check=document.createElement('input');check.type='checkbox';check.autocomplete='off';
      label.append(check,...li.childNodes);li.append(label);check.onchange=count;
    });
    $('button',row).onclick=()=>{all('input',safety).forEach(x=>x.checked=false);count()};
    count();
  }
  // Reader tools change text lengths. Saved quotations let notes survive edits.
  all('.code-block').forEach(block=>{
    const code=$('code',block);
    let heading=$('.code-title',block);
    if(!heading){heading=document.createElement('div');heading.className='code-title';heading.textContent=code.className.slice(5);block.prepend(heading)}
    const filename=heading.textContent;
    if(/^[a-z0-9_-]+\.(ino|txt|py)$/i.test(filename)){
      const save=document.createElement('button');
      save.textContent='下载 '+filename.slice(filename.lastIndexOf('.'));
      save.onclick=()=>{
        const a=document.createElement('a');
        a.download=filename;a.href=URL.createObjectURL(new Blob([code.textContent+'\n'],{type:'text/plain;charset=utf-8'}));
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
      };
      heading.append(save);
    }
    const copy=document.createElement('button');copy.textContent='复制代码';heading.append(copy);
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(code.textContent);copy.textContent='已复制'}
      catch(err){const r=document.createRange();r.selectNodeContents(code);const s=getSelection();s.removeAllRanges();s.addRange(r);copy.textContent=document.execCommand('copy')?'已复制':'已选中，请手动复制'}
      setTimeout(()=>copy.textContent='复制代码',1800);
    };
  });
  all('.photo button').forEach(button=>button.onclick=()=>{
    const target=$('#zoom .fig'), img=$('img',button).cloneNode();
    img.loading='eager';
    target.replaceChildren(img,button.nextElementSibling.cloneNode(true));
    $('#zoom').showModal();target.scrollTo(0,0);
  });
  // The inline photo and its enlarged copy work independently.
  function bindScene(card, enlarged=false){
    const toggle=$('.scene-toggle',card), picture=$('.scene-open',card);
    const points=all('[data-point]',card);
    const showPins=visible=>{
      toggle.setAttribute('aria-pressed',visible);
      toggle.textContent=visible?'隐藏标记':'显示标记';
      all('.scene-pin',card).forEach(b=>b.hidden=!visible);
      if(!visible)points.forEach(b=>b.setAttribute('aria-pressed',false));
    };
    toggle.onclick=()=>showPins(toggle.getAttribute('aria-pressed')!=='true');
    points.forEach(button=>button.onclick=()=>{
      const point=button.getAttribute('aria-pressed')==='true'?'':button.dataset.point;
      showPins(true);
      points.forEach(b=>b.setAttribute('aria-pressed',b.dataset.point===point));
      if(point && enlarged && button.classList.contains('scene-step')){
        $('.scene-pin[data-point="'+point+'"]',card).scrollIntoView({block:'nearest',inline:'center'});
      }
    });
    if(enlarged){
      $('img',card).loading='eager';
      picture.replaceWith($('img',picture));
    }else{
      picture.onclick=()=>showZoom([], [card]);
    }
  }
  function showZoom(drawings,cards){
    const target=$('#zoom .fig');target.replaceChildren();
    drawings.forEach(svg=>{
      const clone=svg.cloneNode(true);
      clone.innerHTML=clone.innerHTML.replaceAll('id="','id="zoom-').replaceAll('url(#','url(#zoom-').replaceAll('href="#','href="#zoom-');
      target.append(clone);
    });
    cards.forEach(card=>{
      const clone=card.cloneNode(true);
      bindScene(clone,true);target.append(clone);
    });
    $('#zoom').showModal();target.scrollTo(0,0);
    if(!drawings.length && cards.length===1){
      const pin=$('.scene-pin[aria-pressed=true]',target);
      if(pin)pin.scrollIntoView({block:'nearest',inline:'center'});
    }
  }
  all('figure.fig').forEach(figure=>{
    const tools=document.createElement('div');tools.className='figure-bar';
    if($('.pair',figure)){
      const modes=[['both','对照'],['abstract','抽象图'],['concrete','形象图'],['application','实际使用图']];
      const panes=all('.pair-pane',figure);
      tools.setAttribute('role','group');tools.setAttribute('aria-label','切换插图和实拍');
      const select=mode=>{
        panes.forEach(el=>el.hidden=mode!=='both'&&!el.classList.contains(mode));
        all('[data-mode]',tools).forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
      };
      for(const [mode,text] of modes){
        const btn=document.createElement('button');
        btn.textContent=text;btn.dataset.mode=mode;btn.onclick=()=>select(mode);
        tools.append(btn);
      }
      all('.scene-card',figure).forEach(card=>bindScene(card));
      const linked=()=>location.hash==='#'+figure.id;
      select(linked()?'application':'both');
      addEventListener('hashchange',()=>{if(linked())select('application')});
    }
    const zoom=document.createElement('button');zoom.innerHTML=icon('max')+'放大';tools.append(zoom);
    figure.prepend(tools);
    const enlarge=()=>showZoom(
      all('svg:not(.ico)',figure).filter(s=>!s.closest('[hidden]')),
      all('.scene-card',figure).filter(s=>!s.closest('[hidden]'))
    );
    zoom.onclick=enlarge;
    all('svg:not(.ico)',figure).forEach(s=>s.onclick=enlarge);
  });
  $('#zoom').onclose=()=>$('#zoom .fig').replaceChildren();
  /* ---------- 标注存储 ---------- */
  var store = lsGet(K.marks, {});
  if (typeof store !== 'object' || !store) store = {};
  var bm = lsGet(K.bm, []);
  if (!Array.isArray(bm)) bm = [];
  bm=bm.filter(f=>Object.hasOwn(TOC,f));
  function pdata() { if (!store[page]) store[page] = { hl: [] }; if (!Array.isArray(store[page].hl)) store[page].hl = []; return store[page]; }
  const noteStatus=document.createElement('div');
  noteStatus.className='np-status';noteStatus.setAttribute('role','status');
  function notice(text){
    noteStatus.textContent=text;
    if(!panel.hidden)refreshUi();
  }
  function saveMarks() {
    if(!lsSet(K.marks, store))notice('未能保存到本机。请在离开前导出 JSON。');
  }
  function saveBm() { if(!lsSet(K.bm, bm))notice('收藏未能保存到本机。请在离开前导出 JSON。'); }
  function findBy(id) { var a = pdata().hl; for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }

  var pop = document.createElement('div');
  pop.className = 'hl-pop';
  pop.hidden = true;
  document.body.appendChild(pop);

  var COLORS = [['y', '黄'], ['g', '绿'], ['b', '蓝'], ['p', '粉']];

  /* ---------- 文本偏移与包裹 ---------- */
  function walkText(cont) {
    var out = [], w = document.createTreeWalker(cont, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { if (n.nodeValue && n.nodeValue.length) out.push(n); }
    return out;
  }
  function getOffsets(cont, range) {
    var pre = document.createRange();
    pre.selectNodeContents(cont);
    pre.setEnd(range.startContainer, range.startOffset);
    var s = pre.toString().length;
    pre.setEnd(range.endContainer, range.endOffset);
    var e = pre.toString().length;
    return [s, e];
  }
  function textAt(cont, s, e) {
    var pos = 0, out = '', nodes = walkText(cont);
    for (var i = 0; i < nodes.length; i++) {
      var t = nodes[i].nodeValue, len = t.length, a = Math.max(s, pos), b = Math.min(e, pos + len);
      if (b > a) out += t.slice(a - pos, b - pos);
      pos += len;
    }
    return out;
  }
  function wrapRange(cont, start, end, id, color) {
    var nodes = walkText(cont), segs = [], pos = 0, i;
    for (i = 0; i < nodes.length; i++) {
      var n = nodes[i], len = n.nodeValue.length, a = Math.max(start, pos), b = Math.min(end, pos + len);
      if (b > a) segs.push({ n: n, a: a - pos, b: b - pos });
      pos += len;
    }
    for (i = 0; i < segs.length; i++) {
      var seg = segs[i], node = seg.n;
      if (seg.b < node.nodeValue.length) node.splitText(seg.b);
      if (seg.a > 0) node = node.splitText(seg.a);
      var mk = document.createElement('mark');
      mk.className = 'hl hl-' + color;
      mk.dataset.id = id; if(!i)mk.id=id;
      node.parentNode.insertBefore(mk, node);
      mk.appendChild(node);
    }
  }
  function unwrapMarks() {
    if (!art) return;
    var marks = art.querySelectorAll('mark.hl');
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i], p = m.parentNode;
      while (m.firstChild) p.insertBefore(m.firstChild, m);
      p.removeChild(m);
      p.normalize();
    }
  }
  function restoreMarks() {
    if (!art) return;
    const text=art.textContent;
    var list = pdata().hl.slice().sort(function (a, b) { return a.s - b.s || a.e - b.e; });
    list.forEach(function (h) {
      if (!h || typeof h.s !== 'number' || h.e - h.s < 1) return;
      try {
        if (art.querySelector('mark.hl[data-id="' + h.id + '"]')) return;
        if (!h.quote) return;
        if (text.slice(h.s,h.e)!==h.quote) {
          let offset=text.indexOf(h.quote);
          if(offset<0 || text.indexOf(h.quote,offset+1)>=0)return;
          h.s=offset;h.e=offset+h.quote.length;
        }
        wrapRange(art, h.s, h.e, h.id, h.c || 'y');
      } catch (e) { /* 页面内容变动时跳过 */ }
    });
  }
  restoreMarks();

  /* ---------- 弹层定位 ---------- */
  function placePop(rect) {
    pop.hidden = false;
    var pr = pop.getBoundingClientRect();
    var vw = window.innerWidth;
    var left = rect.left + rect.width / 2 - pr.width / 2;
    left = Math.max(8, Math.min(left, vw - pr.width - 8));
    var top = rect.top - pr.height - 10;
    if (top < 64) top = rect.bottom + 12;
    pop.style.left = (left + (window.scrollX || 0)) + 'px';
    pop.style.top = (top + (window.scrollY || 0)) + 'px';
  }

  /* ---------- 划线 ---------- */
  function showSelPop(rect, s, e) {
    pop.dataset.mode = 'sel';
    var h = '<div class="pop-row"><span class="pop-label">划线</span>';
    COLORS.forEach(function (c) { h += '<button type="button" class="sw sw-' + c[0] + '" data-c="' + c[0] + '" title="' + c[1] + '色划线" aria-label="' + c[1] + '色划线"></button>'; });
    h += '</div>';
    pop.innerHTML = h;
    placePop(rect);
    pop.querySelectorAll('.sw').forEach(function (b) {
      b.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
      b.addEventListener('click', function () { addHighlight(s, e, b.dataset.c); });
    });
  }
  function addHighlight(s, e, c) {
    var id = 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    pdata().hl.push({ id: id, s: s, e: e, quote: textAt(art,s,e), c: c, note: '', star: false, ts: Date.now() });
    saveMarks();
    try { wrapRange(art, s, e, id, c); } catch (err) {}
    if (window.getSelection) window.getSelection().removeAllRanges();
    pop.hidden = true;
    refreshUi();
  }
  function handleSel() {
    if (pop.dataset.mode === 'mark') return;
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return;
    var r = sel.getRangeAt(0);
    if (!art.contains(r.commonAncestorContainer)) return;
    var sc = r.startContainer.parentElement, ec = r.endContainer.parentElement;
    if (all('.code-block,figure,.sim,.extra-lab,.pal,button,.dk-log-entry,#duck-log,.case-sheet,#case-nav,.preflight,.check-row',art).some(n=>r.intersectsNode(n))) return;
    var offs = getOffsets(art, r);
    if (offs[1] - offs[0] < 2 || offs[1] - offs[0] > 1200) return;
    showSelPop(r.getBoundingClientRect(), offs[0], offs[1]);
  }
  if (art) {
    document.addEventListener('touchend',e=>{if(!pop.contains(e.target))setTimeout(handleSel,80)});
    document.addEventListener('mouseup', function (ev) {
      if (pop.contains(ev.target)) return;
      if (ev.target.closest && ev.target.closest('mark.hl')) return;
      setTimeout(handleSel, 10);
    });
    document.addEventListener('keyup', function (ev) {
      if (ev.key === 'Escape') { pop.hidden = true; return; }
      if (ev.key === 'Shift') handleSel();
    });
    document.addEventListener('mousedown', function (ev) {
      if (pop.hidden) return;
      if (pop.contains(ev.target)) return;
      if (ev.target.closest && ev.target.closest('mark.hl')) return;
      pop.hidden = true;
      pop.dataset.mode = '';
    });
  }

  /* ---------- 点划线：笔记 / 换色 / 删除 ---------- */
  function openMarkPop(mk) {
    var id = mk.dataset.id, h = findBy(id);
    if (!h) { unwrapMarks(); restoreMarks(); return; }
    pop.dataset.mode = 'mark';
    var sw = '<span class="pop-label">颜色</span>';
    COLORS.forEach(function (c) {
      sw += '<button type="button" class="sw sw-' + c[0] + (h.c === c[0] ? ' on' : '') + '" data-c="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '"></button>';
    });
    pop.innerHTML =
      '<div class="pop-note"><textarea rows="3" placeholder="写点笔记…（自动存在本机）"></textarea></div>' +
      '<div class="pop-row">' + sw + '<button type="button" class="pop-del" title="删除这条划线">删除</button></div>';
    var ta = pop.querySelector('textarea');
    ta.value = h.note || '';
    ta.addEventListener('input', function () { h.note = ta.value; saveMarks(); if (!panel.hidden) renderPanel(); });
    pop.querySelectorAll('.sw').forEach(function (b) {
      b.addEventListener('click', function () {
        h.c = b.dataset.c; saveMarks();
        pop.querySelectorAll('.sw').forEach(function (x) { x.classList.toggle('on', x.dataset.c === h.c); });
        all('mark.hl',art).filter(x=>x.dataset.id===id).forEach(x=>x.className='hl hl-'+h.c);
        refreshUi();
      });
    });
    pop.querySelector('.pop-del').addEventListener('click', function () {
      store[page].hl = pdata().hl.filter(function (x) { return x.id !== id; });
      saveMarks();
      pop.hidden = true; pop.dataset.mode = '';
      unwrapMarks(); restoreMarks(); refreshUi();
    });
    placePop(mk.getBoundingClientRect());
  }
  if (art) {
    art.addEventListener('click', function (ev) {
      var mk = ev.target.closest ? ev.target.closest('mark.hl') : null;
      if (!mk) return;
      ev.preventDefault();
      openMarkPop(mk);
    });
  }

  /* ---------- 标注面板 ---------- */
  var panel = document.createElement('aside');
  panel.className = 'notes-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', '我的标注与收藏');
  document.body.appendChild(panel);

  async function importNotes(file){
    if(!file)return;
    if(file.size>8*1024*1024){notice('文件超过 8 MB，请检查是否选中了标注文件。');return}
    let staged;
    try{
      const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      staged=mergeBackup(data,TOC,bm,store);
    }catch(e){
      notice('读取失败。请选择从本书「标注与收藏」导出的 JSON 文件。现有记录未改动。');return;
    }
    const {added,skipped,newPages,conflicts}=staged;
    const report=(skipped?' 跳过了 '+skipped+' 条无法识别的记录。':'')+
      (conflicts?' '+conflicts+' 条同名标注将另存一份。':'');
    if(!added&&!newPages){notice('没有可新增的标注或收藏。'+report);return}
    if(!window.confirm('将新增 '+added+' 条标注、'+newPages+' 个收藏。已有内容会保留。'+report+'\n确认合并到本机吗？'))return;
    const prevStore=store;
    if(added&&!lsSet(K.marks,staged.marks)){
      notice('保存失败，可能是浏览器空间不足。本次未导入，原有内容未改动。');return;
    }
    if(newPages&&!lsSet(K.bm,staged.bookmarks)){
      if(added)lsSet(K.marks,prevStore);
      notice('浏览器未能保存收藏，请检查本地存储后重试。');return;
    }
    store=staged.marks;bm=staged.bookmarks;
    pop.hidden=true;pop.dataset.mode='';
    unwrapMarks();restoreMarks();
    notice('已导入 '+added+' 条标注、'+newPages+' 个收藏。'+(skipped?'已跳过 '+skipped+' 条。':'')+'正文有改动时可在这里查看原摘录。');
  }
  function renderPanel() {
    var h = '<div class="np-head"><span>我的标注与收藏</span><button type="button" class="np-close" aria-label="关闭">×</button></div>';
    h += '<div class="np-scroll">';
    h += '<div class="np-sec">收藏的页面（' + bm.length + '）</div>';
    if (!bm.length) h += '<div class="np-empty">还没有收藏。点章页右上角的书签图标，把这一页放进收藏夹。</div>';
    else {
      h += '<ul class="np-list">';
      bm.forEach(function (f) {
        var t = TOC[f] || f, cur = (f === file) ? '<em>本页</em>' : '';
        h += '<li><a href="' + esc(pageURL(f)) + '">' + esc(t) + '</a>' + cur + '<button type="button" class="np-x" data-bm="' + esc(f) + '" title="取消收藏">×</button></li>';
      });
      h += '</ul>';
    }
    if (art) {
      var hl = pdata().hl;
      h += '<div class="np-sec">本页划线（' + hl.length + '）</div>';
      if (!hl.length) h += '<div class="np-empty">选中正文里的文字，松开鼠标后点弹出的色块即可划线；再点划线本身可以写笔记、换色或删除。</div>';
      else {
        h += '<ul class="np-hl">';
        hl.forEach(function (x) {
          var linked=!!document.getElementById(x.id);
          var snip = (x.quote||'旧版划线 · 位置已变化').replace(/\s+/g, ' ').trim();
          if (snip.length > 46) snip = snip.slice(0, 46) + '…';
          h += '<li data-id="' + esc(x.id) + '"><span class="np-dot hl-' + esc(x.c || 'y') + '"></span><div class="np-body"><div class="np-text">' + esc(snip) + '</div>' + (!linked?'<small>原文已变动，保留摘录</small>':'') +
               (x.note ? '<div class="np-note-txt">' + esc(x.note) + '</div>' : '') + '</div>' +
               '<button type="button" class="np-x" data-del="' + esc(x.id) + '" title="删除划线">×</button></li>';
        });
        h += '</ul>';
      }
    }
    Object.entries(store).forEach(([key,data])=>{
      if((art&&key===page)||!TOC[key+'.html']||!Array.isArray(data.hl)||!data.hl.length)return;
      h+='<div class="np-sec">'+esc(TOC[key+'.html'])+'</div><ul class="np-hl">';
      data.hl.forEach(x=>{h+='<li><a href="'+esc(pageURL(key+'.html'))+'#'+encodeURIComponent(x.id)+'">'+esc(x.quote?.slice(0,65)||'旧版划线')+(x.note?'<div class="np-note-txt">'+esc(x.note)+'</div>':'')+'</a></li>'});
      h+='</ul>';
    });
    h += '</div><div class="np-foot">';
    h += '<button type="button" id="npExport">导出 JSON</button><button type="button" id="npImport">导入 JSON</button><input type="file" accept=".json,application/json" hidden id="npFile">';
    if (art) h += '<button type="button" id="npClear" class="danger">清空本页划线</button>';
    h += '</div>';
    panel.innerHTML = h;
    $('.np-foot',panel).before(noteStatus);
    const picker=$('#npFile',panel);
    $('#npImport',panel).onclick=()=>picker.click();
    picker.onchange=()=>{const chosen=picker.files[0];picker.value='';importNotes(chosen)};
    panel.querySelector('.np-close').addEventListener('click', function () { panel.hidden = true; });

    panel.querySelectorAll('[data-bm]').forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.bm; bm = bm.filter(function (x) { return x !== f; }); saveBm(); refreshUi();
      });
    });
    panel.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        store[page].hl = pdata().hl.filter(function (x) { return x.id !== b.dataset.del; });
        saveMarks(); unwrapMarks(); restoreMarks(); refreshUi();
      });
    });
    panel.querySelectorAll('.np-hl li').forEach(function (li) {
      li.addEventListener('click', function (ev) {
        if (ev.target.closest('[data-del]')) return;
        var mk = art && art.querySelector('mark.hl[data-id="' + li.dataset.id + '"]');
        if (mk) {
          panel.hidden=true;
          const details=mk.closest('details');if(details)details.open=true;
          mk.scrollIntoView({ behavior: root.classList.contains('no-anim')?'instant':'smooth', block: 'center' });
          mk.classList.add('hl-flash');
          setTimeout(function () { mk.classList.remove('hl-flash'); }, 1400);
        }
      });
    });
    var ex = panel.querySelector('#npExport');
    if (ex) ex.addEventListener('click', function () {
      var data = { book: '给软件工程师看的硬件入门小册子', exportedAt: new Date().toISOString(), bookmarks: bm, marks: store };
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'hardware-book-notes.json';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    });
    var clr = panel.querySelector('#npClear');
    if (clr) clr.addEventListener('click', function () {
      if (!window.confirm('清空本页的全部划线？（收藏不受影响）')) return;
      store[page].hl = []; saveMarks(); unwrapMarks(); refreshUi();
    });
  }

  function refreshUi() {
    var cEl = document.getElementById('tbCount');
    if (cEl) cEl.textContent = Object.values(store).reduce((n,x)=>n+(x.hl?.length||0),0)||'';
    var bEl = document.getElementById('tbBm');
    if (bEl) {
      var on = bm.indexOf(file) >= 0;
      bEl.setAttribute('aria-pressed',on);
      bEl.classList.toggle('on', on);
      bEl.title = on ? '已收藏本页（点击取消）' : '收藏本页';
    }
    if (!panel.hidden) renderPanel();
  }
  {
    var bBtn = document.getElementById('tbBm');
    if (bBtn) bBtn.addEventListener('click', function () {
      var i = bm.indexOf(file);
      if (i >= 0) bm.splice(i, 1); else bm.push(file);
      saveBm(); refreshUi();
    });
    var nBtn = document.getElementById('tbNotes');
    if (nBtn) nBtn.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) renderPanel();
    });
  }
  refreshUi();
})();
