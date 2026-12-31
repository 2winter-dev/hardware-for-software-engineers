// Local, offline-capable photo table. None of the reader's images are persisted.
(() => {
  const all = (el, sel) => Array.from(el.querySelectorAll(sel))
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
    }else{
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
      pitch=(id==='switch'?.59:.22)
    }
    const {width:w,height:h}=canvas
    const frame=ctx.createImageData(w,h)
    const depth=new Float32Array(w*h)
    const scale=id==='meter'?75:id==='switch'?85:(id==='led'||id==='capacitor'?80:91)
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
