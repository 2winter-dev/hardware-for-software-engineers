/* Continuity on the unpopulated drawer board. No components or power. */
;(()=>{
  const root=document.getElementById('board-test')
  const get=id=>root.querySelector('#bw-'+id)
  const all=s=>Array.from(root.querySelectorAll(s))
  const pads=all('[data-pad]')
  const net=p=>+p.dataset.net
  const pairs=[1,2,3,4].map(n=>pads.filter(p=>net(p)===n))
  for(const jack of ['J1','J2'])pairs.push(pads.filter(p=>p.dataset.pad.startsWith(jack+'.')))
  const keypad=pads.slice().sort((a,b)=>a.dataset.pad.localeCompare(b.dataset.pad)).map(p=>{
    const b=document.createElement('button')
    b.textContent=p.dataset.pad
    b.onclick=()=>p.click()
    get('keypad').append(b)
    return [p,b]
  })
  const records={A:{},B:{},C:{}}
  let selected=[]
  function report(){
    const r=records[root.dataset.case]
    const n=Object.keys(r).length
    get('count').textContent=n+'/6'
    get('steps').replaceChildren(...pairs.map(([a,b],i)=>{
      const li=document.createElement('span')
      const wanted=i<4
      const result=i in r?(wanted===r[i]?'符合':'异常'):'待测'
      li.textContent=a.dataset.pad+' ↔ '+b.dataset.pad+'　'+(wanted?'应通':'应断')+' · '+result
      if(result==='异常')li.className='bw-error'
      return li
    }))
  }
  function render(){
    const [a,b]=selected
    for(const p of pads){
      p.setAttribute('aria-pressed',String(selected.includes(p)))
      p.dataset.probe=p===a?'black':p===b?'red':''
    }
    keypad.forEach(([p,b])=>b.setAttribute('aria-pressed',String(selected.includes(p))))
    let msg='先点一个焊盘放黑表笔，再点另一个放红表笔。测完一对，直接选下一对。'
    if(a)msg='黑笔在 '+a.dataset.pad+'。红笔放哪里？'
    if(b){
      const mode=root.dataset.case
      const connected=net(a)===net(b)
      const ok=connected?!(mode==='B'&&net(a)===3):(mode==='C'&&net(a)+net(b)===3)
      const id=pairs.findIndex(pair=>pair.includes(a)&&pair.includes(b))
      const r=records[mode]
      if(id>=0)r[id]=ok
      msg=a.dataset.pad+' ↔ '+b.dataset.pad+'　'+(ok?'响 · 导通。':'不响 · 断开。')
      msg+=ok===connected?(ok?'符合预期，两个焊盘之间有铜线。':'符合预期，这两个焊盘本来就要分开。'):
        ok?'本该分开的两条线相通了。保持断电，看看开关的两端是否被短接。':'同一条线的两端却不相通。换个接触点复测，再沿着板底找断点。'
      if(Object.keys(r).length===6) msg+=pairs.some((_,i)=>r[i]!== (i<4))?
        '六次检查已做完，有异常，暂不上电。':'六次结果都符合预期。装配后还有新的检查。'
    }
    get('out').textContent=msg
    report()
  }
  pads.forEach(p=>p.onclick=()=>{
    selected=selected.length===1?(selected[0]===p?[]:[selected[0],p]):[p]
    render()
  })
  get('clear').onclick=()=>{selected=[];render()}
  get('flip').onclick=()=>{
    const back=root.classList.toggle('bw-back')
    get('flip').textContent=back?'翻回元件面':'翻到焊接面'
  }
  all('[data-sample]').forEach(b=>b.onclick=()=>{
    root.dataset.case=b.dataset.sample
    all('[data-sample]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
    selected=[]
    root.classList.remove('bw-back')
    get('flip').textContent='翻到焊接面'
    render()
  })
  render()
})()
