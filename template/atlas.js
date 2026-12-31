// Local, offline-capable photo table. None of the reader's images are persisted.
(() => {
  const all = (el, sel) => Array.from(el.querySelectorAll(sel))
  function catalogue(root) {
    const one=s=>root.querySelector(s)
    const filter=one('.at-filter'), input=one('input'), grid=one('.at-grid')
    const groups=all(filter,'[data-filter]'), modes=all(root,'[data-mode]')
    const cards=all(grid,'[data-group]'), byID=new Map(cards.map(c=>[c.dataset.slug,c]))
    const title=card=>card.querySelector('img').alt
    const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s‐‑–−-]/g,'')
    const fields=cards.map(c=>normalize(c.dataset.find))
    const query=new URLSearchParams(location.search)
    let group=groups.find(b=>b.dataset.filter===query.get('group'))?.dataset.filter||''
    const compare=one('.at-compare'),quiz=one('.at-quiz')
    const pairs=all(compare,'[data-pair]'),selects=all(compare,'select')
    function search(){
      const words=input.value.trim().split(/\s+/).map(normalize)
      let count=0
      cards.forEach((item,i)=>{
        item.hidden=!!(group&&item.dataset.group!==group)||!words.every(w=>fields[i].includes(w))
        if(!item.hidden)count++
      })
      groups.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===group)))
      one('[role=status]').textContent=count?'找到 '+count+' 件 · 点照片，转过来看另一面。':'没有找到，试试重置分类或输入更短的型号。'
    }
    groups.forEach(b=>b.onclick=()=>{group=b.dataset.filter;search()})
    input.oninput=search
    one('[data-clear]').onclick=()=>{group='';input.value='';search();input.focus()}

    function node(tag,cls,text){
      const el=document.createElement(tag)
      el.className=cls
      if(text)el.textContent=text
      return el
    }
    function picture(card,hiddenName=false){
      const block=node('div','at-shot')
      const img=card.querySelector('img').cloneNode()
      img.loading='eager'
      if(hiddenName){
        img.alt='待辨认的元件照片'
        block.append(img)
      }else{
        const a=card.querySelector('a').cloneNode()
        a.append(img,title(card)+' ↗')
        block.append(a)
      }
      const credit=card.querySelector('small').cloneNode(true)
      if(hiddenName)all(credit,'[title]').forEach(a=>a.removeAttribute('title'))
      block.append(credit)
      return block
    }
    for(const select of selects){
      for(const g of groups.slice(1)){
        const group=node('optgroup','')
        group.label=g.dataset.filter
        for(const card of cards.filter(c=>c.dataset.group===group.label)){
          group.append(new Option(title(card),card.dataset.slug))
        }
        select.append(group)
      }
      select.onchange=drawPair
    }
    // Shared comparisons open the same pair. Local file URLs may disallow query changes.
    function remember(pair){
      if(location.protocol==='file:')return
      const url=new URL(location.href)
      if(pair)url.searchParams.set('compare',pair)
      else url.searchParams.delete('compare')
      if(url.href!==location.href)history.replaceState(history.state,'',url)
    }
    function drawPair(){
      const ids=selects.map(s=>s.value), items=ids.map(id=>byID.get(id))
      remember(ids.join(','))
      selects.forEach((s,i)=>Array.from(s.options).forEach(o=>o.disabled=o.value===ids[1-i]))
      pairs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pair===ids.join(','))))
      const out=one('.at-result'), shots=node('div','at-cols')
      shots.append(...items.map(c=>picture(c)))
      out.replaceChildren(shots)
      for(const [field,heading] of [['hint','看哪里'],['choose','怎么选'],['check','怎么试'],['fault','不对劲时先查什么']]){
        const row=node('div','at-cols')
        for(const item of items){
          const cell=node('div','at-cell')
          cell.append(node('b','',title(item)),item.dataset[field])
          row.append(cell)
        }
        out.append(node('div','at-criterion',heading),row)
      }
    }
    function pair(ids){
      selects.forEach((s,i)=>s.value=ids[i])
      drawPair()
    }
    pairs.forEach(b=>b.onclick=()=>pair(b.dataset.pair.split(',')))
    const requested=(query.get('compare')||'').split(',')
    const valid=requested.length===2&&requested[0]!==requested[1]&&requested.every(k=>byID.has(k))

    function shuffle(array){
      const copy=[...array]
      for(let i=copy.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1))
        const tmp=copy[i]
        copy[i]=copy[j]
        copy[j]=tmp
      }
      return copy
    }
    function action(text,handler){
      const button=node('button','',text)
      button.type='button'
      button.onclick=handler
      return button
    }
    function round(deck){
      let i=0
      const missed=[]
      const next=()=>{
        const current=deck[i]
        const choices=node('div','at-choices')
        if(!current){
          const score=node('div','at-verdict','这一轮认对了 '+(deck.length-missed.length)+' / '+deck.length+' 件。')
          if(missed.length)choices.append(action('再练认错的 '+missed.length+' 件',()=>round(shuffle(missed))))
          choices.append(action('换五件',()=>round(shuffle(cards).slice(0,5))))
          quiz.replaceChildren(score,choices)
          choices.firstChild.focus({preventScroll:true})
          return
        }
        const others=cards.filter(c=>c!==current&&c.dataset.group===current.dataset.group)
        const intro=node('div','at-prompt','第 '+(++i)+' / '+deck.length+' 题 · 照片里的零件叫什么？')
        const verdict=node('div','at-verdict')
        verdict.setAttribute('role','status')
        quiz.replaceChildren(intro,picture(current,true),choices,verdict)
        for(const candidate of shuffle([current,...shuffle(others).slice(0,2)])){
          const button=action(title(candidate),()=>{
            const ok=candidate===current
            if(!ok)missed.push(current)
            for(const b of choices.children){
              b.disabled=true
              b.dataset.answer=String(b.textContent===title(current))
            }
            const link=current.querySelector('a').cloneNode()
            link.textContent='转过来看引脚 ↗'
            const more=action(i===deck.length?'看成绩':'下一题',next)
            verdict.append(node('strong','',ok?'认对了。':'这是'+title(current)+'。'),current.dataset.hint,
              node('br',''),link,more)
            more.focus({preventScroll:true})
          })
          choices.append(button)
        }
        if(i>1)choices.firstChild.focus({preventScroll:true})
      }
      next()
    }
    function show(mode){
      grid.hidden=filter.hidden=mode!=='list'
      quiz.hidden=mode!=='quiz'
      compare.hidden=mode!=='compare'
      modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
      if(mode==='compare'){
        if(!one('.at-result').childElementCount)pair(valid?requested:pairs[0].dataset.pair.split(','))
        else remember(selects.map(s=>s.value).join(','))
      }else remember('')
      if(mode==='quiz'&&!quiz.childElementCount)round(shuffle(cards).slice(0,5))
    }
    modes.forEach(b=>b.onclick=()=>show(b.dataset.mode))
    one('.at-modes').hidden=false
    search()
    show(valid?'compare':'list')
  }
  for(const root of all(document,'[data-atlas="catalogue"]'))catalogue(root)
  for (const study of all(document, '[data-atlas="study"]')) {
    const tabs = all(study,'[data-layer]'), frames = all(study, '.at-frames .photo')
    const choose = index => {
      tabs.forEach((button,i)=>button.setAttribute('aria-pressed', String(i===index)))
      frames.forEach((frame,i)=>{frame.hidden = i!==index})
      study.querySelector('.at-signal').textContent=frames[index].dataset.flow
    }
    tabs.forEach((button,i)=>button.addEventListener('click',()=>choose(i)))
    choose(0)
  }
  for (const p of all(document,'[data-atlas="pin"]')) wire(p)
  for (const p of all(document,'[data-atlas="turn"]')) turntable(p)

  function wire(p) {
    const q=s=>p.querySelector(s), flip=q('.at-flip'), board=q('.at-device')
    const options=all(p,'.at-connections button'), local=q('.at-local'), file=q('.at-file')
    const photo=q('.at-local img'), clear=q('.at-clear'), status=q('.at-status'), hint=q('.at-help')
    const names=options.map(b=>b.querySelector('b').textContent)
    const sensor=p.id==='pin-tof'
    let selected=sensor?2:0
    const drawing=document.querySelector(sensor?'figure.fig svg[viewBox="0 0 640 242"]':'figure.fig svg[viewBox="0 0 640 258"]')
    // The original schematic stays intact for reading and magnification.
    const diagram=drawing?.cloneNode(true)
    const traces=sensor?['','M172 79H390','M172 187H390','M172 115H390','M172 151H390','','']:
                         ['M166 96H490','M380 136H490','M380 175H490M166 175H207V221H414V175']
    let mark
    if(diagram){
      diagram.classList.add('at-overlay')
      diagram.querySelectorAll('.anim-flow').forEach(el=>el.remove())
      mark=document.createElementNS('http://www.w3.org/2000/svg','path')
      for(const [attr,val] of Object.entries({stroke:'#ed9312','stroke-linecap':'round','stroke-width':6,fill:'none'}))
        mark.setAttribute(attr,val)
      diagram.appendChild(mark)
      hint.after(diagram)
    }
    function select(i){
      selected=i
      all(p,'[data-at-pin]').forEach(b=>b.setAttribute('aria-pressed', String(+b.dataset.atPin===i)))
      const b=options[i]
      hint.textContent=names[i]+'　'+b.dataset.hint
      if(mark)mark.setAttribute('d',traces[i])
      if(!local.hidden) status.textContent='已选 '+names[i]+'，点照片中的对应位置。'
    }
    function bind(btn){
      const activate=()=>select(+btn.dataset.atPin)
      btn.addEventListener('click',activate)
      btn.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse')activate() })
      btn.addEventListener('focus',activate)
    }
    all(p,'[data-at-pin]').forEach(bind)
    flip.addEventListener('click',()=>{
      const back=board.classList.toggle('at-flipped')
      flip.setAttribute('aria-pressed',String(back))
      flip.textContent=back?'翻到正面 ↺':'翻到背面 ↻'
    })
    select(selected)

    let url=''
    function forget(){
      if(url) URL.revokeObjectURL(url)
      url=''
      photo.removeAttribute('src')
      all(local,'button').forEach(el=>el.remove())
      local.hidden=clear.hidden=true
      status.textContent=file.value=''
    }
    clear.onclick=forget
    window.addEventListener('pagehide',forget)
    file.onchange=()=>{
      const f=file.files[0]
      if(!f)return
      if(f.size>16*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)){
        file.value=''
        status.textContent='请选择不超过 16 MiB 的 JPG、PNG 或 WebP 照片。'
        return
      }
      forget()
      const next=URL.createObjectURL(f)
      url=next
      photo.onload=()=>{
        if(url!==next)return
        local.hidden=clear.hidden=false
        select(selected)
      }
      photo.onerror=()=>{
        if(url!==next)return
        forget()
        status.textContent='无法读取这张照片。请换一张。'
      }
      photo.src=next
    }
    photo.onclick=e=>{
      const area=photo.getBoundingClientRect()
      let b=local.querySelector('[data-at-pin="'+selected+'"]')
      if(!b){
        b=document.createElement('button')
        b.type='button'
        b.dataset.atPin=selected
        b.textContent=names[selected]
        bind(b)
        local.appendChild(b)
      }
      const within=(v,dim,sz)=>100*Math.max(sz/2,Math.min(dim-sz/2,v))/dim+'%'
      b.style.left=within(e.clientX-area.left,area.width,b.offsetWidth)
      b.style.top=within(e.clientY-area.top,area.height,b.offsetHeight)
      select(selected)
      status.textContent=names[selected]+' 已标出。再点另一处可以移动它。'
    }
  }

  // A small colour-shaded mesh renderer keeps the rotating exhibits available
  // even on an offline phone without WebGL. A depth buffer handles overlapping pins.
  function geometry(id) {
    const faces=[], steel=0xb2bdc9, brass=0xe2ae56, dark=0x323b49, red=0xd73433
    function face(vertices,colour){
      faces.push([vertices,colour>>16,(colour>>8)&255,colour&255])
    }
    function box(x,y,z,w,h,d,c){
      const corners=Array.from({length:8},(_,n)=>[x+(n&1?w:-w)/2,y+(n&2?h:-h)/2,z+(n&4?d:-d)/2])
      for(const order of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]])
        face(order.map(n=>corners[n]),c)
    }
    function tube(axis,x,y,z,r,l,c,tip=r,steps=36){
      const ring=(offset,radius)=>Array.from({length:steps},(_,i)=>{
        const phi=i*2*Math.PI/steps,a=Math.cos(phi)*radius,b=Math.sin(phi)*radius
        return axis==='x'?[x+offset,y+a,z+b]:axis==='y'?[x+b,y+offset,z+a]:[x+a,y+b,z+offset]
      })
      const lo=ring(-l/2,r),hi=ring(l/2,tip)
      for(let i=0;i<steps;i++){
        const n=(i+1)%steps
        face([lo[i],lo[n],hi[n],hi[i]],c)
      }
      face([...lo].reverse(),c)
      face(hi,c)
    }
    /*__EXHIBITS__*/
    if(id==='resistor'||id==='diode'||id==='wire'){
      if(id==='wire'){
        tube('x',0,0,0,.11,3.4,0x147ab0)
        for(const d of [-1,1]){
          box(2*d,0,0,.86,.32,.32,dark)
          box(2.76*d,0,0,.7,.105,.105,brass)
          for(const z of [-.17,.17])box(2.02*d,0,z,.2,.125,.025,steel)
        }
      }else{
        for(const s of [-1,1])tube('x',s*2.13,0,0,.058,1.89,steel)
        if(id==='resistor'){
          const tan=0xefce97
          let x=-1.26
          for(const [w,r,tip,c] of [[.11,.31,.46,tan],[.22,.46,.46,tan],[.16,.46,.46,red],[.18,.46,.39,tan],[.16,.39,.39,red],[.22,.39,.39,tan],[.16,.39,.39,0x7a432b],[.46,.39,.39,tan],[.16,.39,.46,tan],[.14,.46,.46,brass],[.34,.46,.46,tan],[.11,.46,.31,tan]]){
            tube('x',x+w/2,0,0,r,w,c,tip)
            x+=w
          }
        }else{
          tube('x',-.32,0,0,.42,1.84,0xe36f38)
          tube('x',.76,0,0,.42,.32,dark)
          tube('x',1.08,0,0,.42,.32,0xe36f38)
        }
      }
    }else if(id==='led'||id==='capacitor'){
      const led=id==='led'
      for(const d of [-1,1]){
        const l=led&&d>0?2.05:2.58
        box(d*.46,.12-l/2,0,.09,l,.1,steel)
      }
      if(led){
        tube('y',0,.15,0,1,.24,0xb12026)
        tube('y',0,.9,0,.87,1.26,red)
        for(let i=0;i<10;i++){
          const t=i*Math.PI/20,u=(i+1)*Math.PI/20
          tube('y',0,1.53+.435*(Math.sin(t)+Math.sin(u)),0,.87*Math.cos(t),.87*(Math.sin(u)-Math.sin(t)),red,.87*Math.cos(u))
        }
      }else{
        tube('z',0,1.03,0,1.29,.4,0xdb812c)
        for(const d of [-1,1])tube('y',.46*d,-.1,0,.13,.52,0xdb812c)
      }
    }else if(id==='potentiometer'){
      tube('y',0,.01,0,1.32,1.13,steel)
      tube('y',0,.58,0,1.37,.12,0x956037)
      tube('y',0,.75,0,.62,.28,brass,.62,6)
      for(let i=0;i<6;i++)tube('y',0,.88+.055*i,0,.49,.04,steel)
      tube('y',0,1.68,0,.32,1,steel)
      box(0,2.18,0,.56,.02,.08,dark)
      box(0,-.28,1.32,2.18,.85,.18,0x804326)
      for(const x of [-.81,0,.81]){
        box(x,-1.07,1.31,.36,1.4,.09,brass)
        box(x,-1.48,1.31,.15,.33,.1,dark)
      }
    }else if(id==='ldr'){
      for(const x of [-.52,.52])tube('y',x,-1.16,0,.061,2.16,steel)
      tube('z',0,.9,0,1.31,.4,0xe1b88d)
      tube('z',0,.9,.218,1.19,.045,0xb05c34)
      // Two comb-shaped electrodes. The gap between them winds back and forth.
      for(const d of [-1,1]){
        box(.82*d,.9,.25,.17,1.49,.047,0xefe5c9)
        tube('z',d*.78,.21,.26,.139,.09,steel)
      }
      for(let i=0;i<7;i++)box((i%2?.15:-.15),.24+i*.22,.25,1.27,.132,.047,0xefe5c9)
    }else if(id==='electrolytic'){
      for(const d of [-1,1])tube('y',d*.47,d<0?-1.32:-1.09,0,.064,d<0?2.0:1.54,steel)
      tube('y',0,.92,0,.99,2.53,0x213d72)
      tube('y',0,-.37,0,.86,.09,dark)
      tube('y',0,2.19,0,.9,.05,steel)
      for(const a of [0,1])box(0,2.22,0,a?.055:1.49,.008,a?1.49:.055,0x6f839a)
      for(let i=0;i<8;i++){
        const a=i*.195,b=(i+1)*.195
        const at=(t,y)=>[Math.cos(t)*1.005,y,Math.sin(t)*1.005]
        face([at(a,-.34),at(a,2.18),at(b,2.18),at(b,-.34)],0xced8e1)
      }
      for(const y of [.05,.65,1.25,1.85])for(const a of [0,.195,.39]){
        const at=(t,v)=>[Math.cos(t)*1.02,v,Math.sin(t)*1.02]
        face([at(a+.49,y),at(a+.49,y+.12),at(a+.685,y+.12),at(a+.685,y)],dark)
      }
    }else if(id==='microswitch'){
      box(0,.1,0,3.84,1.94,1.14,dark)
      for(const x of [-1.28,1.28])for(const z of [-.58,.58]){
        tube('z',x,-.24,z,.24,.04,steel)
        tube('z',x,-.24,z,.16,.05,0x131823)
      }
      for(const x of [-1.5,0,1.5]){
        box(x,-1.27,0,.32,1.08,.11,brass)
        box(x,-1.59,0,.14,.21,.13,dark)
      }
      box(-1.6,1.12,0,.2,.28,.54,steel)
      box(-.44,1.22,0,.49,.36,.48,red)
      for(const [x,y,d] of [[-1.7,1.25,-1],[1.95,1.72,1]]){
        const end=[[x,y,.31],[x,y,-.31],[x,y+.13,-.31],[x,y+.13,.31]]
        face(d>0?end:end.reverse(),steel)
      }
      for(let i=0;i<2;i++){
        const s=i?1:-1
        const corners=[[-1.7,1.25],[1.95,1.72],[1.95,1.85],[-1.7,1.38]]
        face((i?corners:corners.slice().reverse()).map(([x,y])=>[x,y,s*.31]),steel)
        const u=i?.13:0
        const a=[[-1.7,1.25+u,.31],[1.95,1.72+u,.31],[1.95,1.72+u,-.31],[-1.7,1.25+u,-.31]]
        face(i?a:a.reverse(),steel)
      }
    }else if(id==='relay'){
      box(0,-.78,0,3.58,.32,1.95,dark)
      for(const x of [-1.44,.23,1.44])for(const z of [-.72,.72])box(x,-1.34,z,.1,.93,.15,steel)
      tube('x',-.59,.19,0,.74,1.7,0xb75a24)
      for(let i=0;i<22;i++)tube('x',-1.4+i*.078,.19,0,.76,.045,0xd08543)
      for(const x of [-1.48,.29])tube('x',x,.19,0,.82,.13,dark)
      tube('x',-.58,.19,0,.26,2.31,steel)
      box(-1.65,.45,0,.14,2.03,.95,steel)
      box(-.13,1.48,0,3.21,.13,.82,steel)
      for(const x of [1.02,1.57]){
        box(x,.12,0,.07,1.54,.59,brass)
        tube('x',x,.63,0,.16,.21,steel)
      }
      box(1.4,1.04,0,.08,.92,.44,brass)
    }else if(id==='npn'){
      for(const x of [-.79,0,.79]){
        box(x,-.99,0,.109,2.62,.09,steel)
        box(x,.08,0,.24,.61,.13,steel)
      }
      const rim=Array.from({length:25},(_,i)=>[1.33*Math.cos(i*Math.PI/24),-1.2*Math.sin(i*Math.PI/24)])
      rim.push([-1.33,.38],[1.33,.38])
      for(let i=0;i<rim.length;i++){
        const [x,z]=rim[i],[u,t]=rim[(i+1)%rim.length]
        face([[x,.24,z],[u,.24,t],[u,2.11,t],[x,2.11,z]],dark)
      }
      face(rim.map(([x,z])=>[x,2.11,z]),dark)
      face(rim.map(([x,z])=>[x,.24,z]).reverse(),dark)
      tube('z',-.86,1.78,.39,.13,.039,0x535c70)
    }else if(id==='switch'){
      box(0,0,0,2.9,1.05,2.9,dark)
      box(0,.6,0,2.83,.15,2.83,steel)
      tube('y',0,1,0,.81,.7,0xcb3837)
      for(const d of [-1,1])for(const k of [-1,1]){
        tube('y',1.07*d,.7,1.07*k,.135,.1,dark)
        box(1.72*d,-.35,k,.58,.16,.23,steel)
        box(1.96*d,-1,k,.11,1.44,.23,steel)
      }
    }else if(id==='motor'){
      tube('x',0,0,0,1.18,2.79,steel)
      tube('x',-1.62,0,0,1.16,.46,0xd5c398)
      tube('x',1.53,0,0,.47,.29,steel)
      tube('x',2.23,0,0,.115,1.13,brass)
      for(const d of [-1,1]){
        box(-2.18,0,.82*d,.71,.32,.1,brass)
        tube('x',1.41,.8*d,0,.125,.04,dark)
      }
    }else if(id==='meter'){
      box(0,0,0,3,4.8,1,0xedae2e)
      box(0,0,.54,2.58,4.3,.14,0x303949)
      box(0,1.36,.64,2.21,.97,.1,0xc1d4bd)
      tube('z',0,-.28,.71,.88,.24,0x59616a)
      box(0,-.28,.92,.27,1.4,.19,dark)
      box(0,.28,1.03,.14,.18,.04,brass)
      for(const x of [-.93,-.31,.31,.93]){
        tube('z',x,-1.68,.67,.224,.15,x===.31?steel:red)
        tube('z',x,-1.68,.77,.13,.08,0x161a1e)
      }
      for(const d of [-1,1])
        for(const k of [-1,1])tube('z',d*.98,k*1.8,-.51,.085,.06,dark)
    }
    return faces
  }
  function turntable(p){
    const canvas=p.querySelector('canvas'),ctx=canvas.getContext('2d')
    if(!ctx){p.querySelector('.at-stage').hidden=true;return}
    const id=p.dataset.item,faces=geometry(id)
    let yaw,pitch,drag
    function reset(){
      yaw=-.44
      pitch=['switch','potentiometer','terminal','socket','header','encoder'].includes(id)?.59:.22
    }
    const {width:w,height:h}=canvas
    const frame=ctx.createImageData(w,h)
    const depth=new Float32Array(w*h)
    const radius=Math.max(...faces.flatMap(([vs])=>vs.map(v=>Math.hypot(...v))))
    const scale=Math.min(91,(h/2-8)/radius)
    function triangle([x,y,z],[u,v,d],[r,s,t],ink){
      const loX=Math.max(0,Math.ceil(Math.min(x,u,r))), hiX=Math.min(w-1,Math.floor(Math.max(x,u,r)))
      const loY=Math.max(0,Math.ceil(Math.min(y,v,s))), hiY=Math.min(h-1,Math.floor(Math.max(y,v,s)))
      u-=x
      r-=x
      v-=y
      s-=y
      const det=u*s-r*v
      if(Math.abs(det)<1e-7)return
      for(let j=loY;j<=hiY;j++){
        for(let i=loX;i<=hiX;i++){
          const a=((i-x)*s-(j-y)*r)/det,b=(u*(j-y)-v*(i-x))/det
          if(a < -1e-6||b < -1e-6||a+b>1.000001)continue
          const at=i+w*j, value=z+a*(d-z)+b*(t-z)
          if(value<depth[at])continue
          depth[at]=value
          const k=at*4
          frame.data[k]=ink[0]
          frame.data[k+1]=ink[1]
          frame.data[k+2]=ink[2]
          frame.data[k+3]=255
        }
      }
    }
    function draw(){
      const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch)
      const project=([x,y,z])=>{
        const a=c*z-s*x
        return [c*x+s*z,u*y-v*a,v*y+u*a]
      }
      frame.data.fill(0)
      depth.fill(-Infinity)
      faces.forEach(([vertices,r,g,b])=>{
        const pts=vertices.map(project)
        const [A,B,C]=pts
        const [x,y,z]=B.map((n,i)=>n-A[i]),[l,m,n]=C.map((t,i)=>t-A[i])
        const nx=y*n-z*m,ny=z*l-x*n,nz=x*m-y*l
        if(nz<1e-9)return
        const dot=(-.38*nx+.76*ny+.52*nz)/Math.hypot(nx,ny,nz)
        const light=.59+.49*Math.max(0,dot),spec=30*Math.pow(Math.max(0,dot),16)
        const ink=[r,g,b].map(t=>t*light+spec)
        const screen=pts.map(([x,y,z])=>[w/2+x*scale,h/2-y*scale,z])
        for(let i=1;i<screen.length-1;i++)triangle(screen[0],screen[i],screen[i+1],ink)
      })
      ctx.putImageData(frame,0,0)
    }
    function spin(x,y){
      yaw+=x
      pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,pitch+y))
      draw()
    }
    canvas.onpointerdown=e=>{
      if(drag||e.button!==0)return
      canvas.setPointerCapture(e.pointerId)
      drag=e
    }
    canvas.onpointermove=e=>{
      if(drag?.pointerId!==e.pointerId)return
      spin((e.clientX-drag.clientX)*.018,(e.clientY-drag.clientY)*.018)
      drag=e
    }
    canvas.onlostpointercapture=()=>{drag=null}
    canvas.onkeydown=e=>{
      const v={ArrowRight:[.25,0],ArrowLeft:[-.25,0],ArrowUp:[0,-.25],ArrowDown:[0,.25]}[e.key]
      if(v){e.preventDefault();spin(...v)}
      if(e.key==='Home'){e.preventDefault();reset();draw()}
    }
    all(p,'[data-spin]').forEach(b=>b.onclick=()=>{
      if(+b.dataset.spin)spin(+b.dataset.spin*Math.PI/4,0)
      else{reset();draw()}
    })
    reset()
    draw()
  }
})()
