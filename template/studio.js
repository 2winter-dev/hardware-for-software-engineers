/* Interactive labs. Units in calculations are named at each boundary.
   All plots use local data, never a physical port. */
;(() => {
  'use strict'
  const clip=(x,a,b)=>Math.max(a,Math.min(x,b))
  const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
  const fmt=(x,n=2)=>Number(x.toFixed(n)).toString()
  function supply(volts,ma,ohms) {
    const a=Math.min(volts/ohms,ma/1000)
    return {a,v:a*ohms,cc:volts>ma*ohms/1000}
  }
  function gate(a,b,carry) {
    const xor=a^b
    return {xor,sum:xor^carry,carry:(a&b)|(xor&carry)}
  }
  function photo(r,us,cap) {
    const final=3.3*r/(r+10), tau=10*r/(10+r)*cap
    return {final,tau,v:tau ? final+(1.65-final)*Math.exp(-us/tau) : final}
  }
  function power(seconds,sleep,usable) {
    const avg=(80*seconds+(60-seconds)*sleep)/60
    return {avg,hours:usable/avg}
  }
  // Quantize the onset and each data level separately, at the acquisition clock.
  function uart(code,baud,rate,fault) {
    const bits=[0,...list(8,i=>(code>>i)&1),fault?0:1]
    const signal=t=>t<0||t>=10?1:bits[Math.floor(t)]
    const dt=9600/rate, period=9600/baud
    const at=t=>dt*(Math.floor(t/dt-.23+1e-9)+.23)
    const samples=[]
    for(let i=-Math.ceil(1/dt); (i+.23)*dt<11; i++){
      const x=(i+.23)*dt
      samples.push([x,signal(x)])
    }
    const start=samples.find(([t,v])=>t>=0&&!v)?.[0]
    if(start===undefined) return {samples,signal,reads:[]}
    const reads=list(9,i=>{
      const t=start+(1.5+i)*period
      return [t,signal(at(t))]
    })
    const byte=reads.slice(0,8).reduce((v,[,bit],i)=>v+(bit<<i),0)
    return {samples,signal,reads,byte,stop:reads[8][1]}
  }
  if(typeof document==='undefined'){
    if(typeof module!=='undefined') module.exports={supply,uart,gate,photo,power}
    return
  }
  const q=(s,p=document)=>p.querySelector(s)
  const nodes=s=>Array.from(document.querySelectorAll(s))
  const tabs=nodes('[data-route]')
  function selectRoute(id){
    tabs.forEach(b=>{
      b.setAttribute('aria-pressed', String(b.dataset.route===id))
      q('#route-'+b.dataset.route).hidden=b.dataset.route!==id
    })
  }
  if(tabs.length) {
    tabs.forEach(b=>b.onclick=()=>selectRoute(b.dataset.route))
    selectRoute('screen')
  }
  const blue='var(--accent)', ink='var(--ink)', rule='var(--rule-strong)', orange='var(--warn)', teal='var(--tip)'
  const line=(d,c=ink,w=2,more='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`
  const txt=(x,y,t,c=ink,size=16)=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" font-size="${size}">${t}</text>`
  const dot=(x,y,r=4,c=blue)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
  const box=(x,y,w,h,c=rule,fill='var(--panel)')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill}" stroke="${c}" stroke-width="1.6"/>`
  const plot=(points,c,w=2,opt='')=>line('M'+points.map(p=>p.map(n=>n.toFixed(2)).join(',')).join('L'),c,w,opt)
  const many=(n,f)=>list(n,f).join('')
  const cell=(x,y,a,b,c=blue,w=138)=>box(x-w/2,y-40,w,80,c)+txt(x,y-6,a,ink,16)+txt(x,y+23,b,c,19)
  const arrow=(x,y)=>line(`M${x-16} ${y}h32m-8 -6l8 6-8 6`,blue)
  const flow=(a,b,c)=>cell(90,106,...a)+arrow(180,106)+cell(270,106,...b)+arrow(360,106)+cell(450,106,...c)
  const led=(x,y,on)=>dot(x,y,29,on?'#f3c44855':'transparent')+dot(x,y,18,on?'#edae27':rule)+line(`M${x-6} ${y-6}l6 8 6-8`,'#fffefa',2)
  const scale=(text,value,lo,hi,step=1,unit='')=>({text,value,lo,hi,step,unit})
  const select=(text,items,value=0)=>({text,items,value})
  function lab(key,title,inputs,draw,actions={},state={},play=null) {
    for (const el of nodes('[data-studio="'+key+'"]')){
      const data={...state,...Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value]))}
      el.classList.add('studio-sim')
      el.innerHTML=`<div class="ss-title">${title}</div><svg viewBox="0 0 540 218" role="img" aria-label="${title}"></svg>
        <div class="ss-control">${Object.entries(inputs).map(([name,s])=>`<label>${s.text}${s.items?
          `<select name="${name}">${s.items.map((o,i)=>`<option value="${i}">${o}</option>`).join('')}</select>`:
          `<output></output><input type="range" name="${name}" min="${s.lo}" max="${s.hi}" step="${s.step}">`}</label>`).join('')}</div>
        <div class="ss-btns">${Object.keys(actions).map(t=>`<button type="button">${t}</button>`).join('')}</div>
        <div class="ss-info" role="status"></div>`
      const elements=Array.from(el.querySelectorAll('[name]'))
      function render(){
        for(const control of elements){
          const name=control.name
          control.value=data[name]
          if(control.type==='range') control.previousElementSibling.value=control.value+inputs[name].unit
        }
        const [art,msg]=draw(data)
        q('svg',el).innerHTML=art
        const info=q('.ss-info',el)
        if(info.textContent!==msg) info.textContent=msg
      }
      elements.forEach(c=>c.oninput=()=>{data[c.name]=Number(c.value);render()})
      el.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{Object.values(actions)[i](data);render()})
      if(play){
        const toggle=document.createElement('button')
        toggle.type='button'
        q('.ss-btns',el).append(toggle)
        let frame=0,start=0,base=0
        const stop=()=>{
          cancelAnimationFrame(frame)
          frame=0
          toggle.textContent=play.title
          toggle.disabled=document.documentElement.classList.contains('no-anim')
          if(toggle.disabled) toggle.textContent='动效已关，可手动拖动'
        }
        const tick=now=>{
          if(document.hidden||toggle.disabled) return stop()
          const [value,done]=play.at(base,(now-start)/1000,data)
          if(value!==data[play.key]){data[play.key]=value;render()}
          if(done) stop()
          else frame=requestAnimationFrame(tick)
        }
        toggle.onclick=()=>{
          if(frame) return stop()
          base=play.from(data)
          start=performance.now()
          toggle.textContent='暂停演示'
          frame=requestAnimationFrame(tick)
        }
        el.addEventListener('input',stop,true)
        el.addEventListener('click',e=>{if(e.target!==toggle&&e.target.closest('button')) stop()},true)
        document.addEventListener('visibilitychange',stop)
        new MutationObserver(stop).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
        stop()
      }
      render()
    }
  }

  lab('drawer','开关装得够靠前吗？',{
    x:scale('抽屉向外拉',32,0,50,1,' mm'),y:scale('按钮比柜框凸出',4,0,7,1,' mm'),
    side:select('两根线接在哪儿',['COM 与 NC','COM 与 NO'])
  },({x,y,side})=>{
    const pressed=y-x>=2, on=pressed===!!side, panel=357+x*2.6
    return [line('M70 31V187H357V150M70 40H357V68',ink,5)+box(panel-260,76,260,66,'#be8e56','#ca995c30')+
      box(panel,58,14,121,'#ad7943','#d6ae78')+line(`M${panel+15} 99h12v22h-12`,ink,4)+
      box(292,150,55,26)+line(`M347 162H${357+2.6*Math.min(x,y)}`,pressed?teal:orange,8)+
      txt(240,208,pressed?'触点已切换':'触点在常态',blue)+led(panel-129,109,on)+txt(240,24,on?'灯亮':'灯灭',on?orange:ink),
      '简化开关压入 2 mm 就换向。'+(y<2?'推到底也压不够。把开关往前挪。':side?'接在常开脚，压下才亮。换到 NC 看看。':'抽屉还差 '+(y-2)+' mm 到底时，灯就会熄灭。实际安装还要核对允许行程。')]
  },{'推到底':d=>d.x=0,'拉开':d=>d.x=35})
  lab('supply','万用表与直流电源',{
    v:scale('设定电压',3.3,0,6,.1,' V'),i:scale('电流上限',20,1,30,1,' mA'),
    r:select('电阻',['330 Ω','1 kΩ','100 Ω']),
    mode:select('旋钮与红笔插孔',['V · VΩ 孔','mA · mA 孔','Ω · VΩ 孔','V · mA 孔']),
    tap:select('表笔接法',['并在电阻两端','断开后串入','只量取下的电阻']),
    limit:select('表的量程',['自动','2 V / 2 mA','20 V / 20 mA'])
  },d=>{
    const r=[330,1000,100][d.r], {v,a,cc}=supply(d.v,d.i,r)
    const live=d.tap!==2, amp=d.mode===1,wrong=d.mode===3||d.mode===2&&live||amp&&d.tap===0
    const reverse=d.rev?-1:1
    const read=d.mode===2?r:(live?reverse*(amp?a*1000:d.tap===1?d.v:v):0)
    const overload=d.limit&&d.mode!==2&&Math.abs(read)>=[0,2,20][d.limit]
    const value=wrong?'停止':overload?'OL':fmt(read)+' '+['V','mA','Ω'][d.mode]
    const open=!live||!amp&&d.tap===1
    const data=wrong?'电源断开':open?fmt(d.v)+' V · 0 mA':fmt(v)+' V · '+fmt(a*1000)+' mA'
    const high=d.rev?ink:orange, low=d.rev?orange:ink
    let fig=cell(100,110,'直流电源',wrong||!live?'隔离':fmt(open?d.v:v)+' V',wrong||!live?rule:blue)
    if(!live||wrong){
      fig+=cell(270,110,'已断开',r+' Ω',rule)+cell(440,110,'万用表',value,wrong?orange:blue)
      if(!wrong) fig+=line('M270 70V56H440V70',high,3)+line('M270 150V164H440V150',low,3)
    }else if(d.tap===1){
      fig+=cell(270,110,'万用表',value)+cell(440,110,'负载',r+' Ω')+
        line('M169 104H201',high,3)+line('M339 104H371',low,3)+line('M440 150V171H100V150',rule,3)
    }else{
      fig+=cell(270,110,'负载',r+' Ω')+cell(440,110,'万用表',value)+
        line('M100 70V51H270V70M100 150V169H270V150',ink,2)+
        line('M270 51H440V70',high,3)+line('M270 169H440V150',low,3)
    }
    const caption=!live||wrong?'外部电源已隔离':(d.rev?'表笔反接':'表笔正接')+' · '+(d.tap===1?'串联':'并联')
    return [fig+txt(270,28,wrong||!live?'停止供电':(open||!cc?'CV':'CC')+'　'+data,teal,19)+txt(270,203,caption,ink),
      wrong?(d.mode===3?'红笔还在电流孔。先断电，把红笔换回 VΩ 孔。':amp?'电流档并联会形成近似短路，已拦截。断电后串入支路。':'测电阻前要断电并隔离电阻，选「只量取下的电阻」。'):overload?'超出量程。换到更大的量程再读。':d.mode===2?'这只电阻的理想读数与表笔方向无关。':!live?'取下的电阻没有供电。':open?'理想电压表串联，回路相当于断开，读到的是电源端电压。':(cc?'达到限流值，电压随负载降低。':'电源维持设定电压。')+' 电阻耗散 '+fmt(v*a*1000)+' mW。']
  },{'交换两支表笔':d=>d.rev=!d.rev})
  lab('scope','信号发生器与示波器',{
    hz:scale('频率',1000,100,2500,100,' Hz'),amp:scale('峰峰值',4,1,8,.5,' V'),
    shape:select('波形',['正弦波','方波','三角波']),time:select('水平刻度',['0.1 ms/格','0.2 ms/格','0.5 ms/格','1 ms/格'],1),
    gain:select('垂直刻度',['0.1 V/格','0.5 V/格','1 V/格','2 V/格'],2),fs:select('采样率',['1 kSa/s','5 kSa/s','50 kSa/s'],2),
    probe:select('探头衰减',['×1','×10']),channel:select('通道设置',['×1','×10']),
    trig:scale('触发电平',0,-4,4,.1,' V')
  },d=>{
    const ms=[.1,.2,.5,1][d.time], vs=[.1,.5,1,2][d.gain], fs=[1,5,50][d.fs]
    const peak=d.amp/2*10**(d.channel-d.probe),locked=Math.abs(d.trig)<peak
    const phase=locked?[Math.asin(d.trig/peak)/(2*Math.PI),0,d.trig/(peak*4)][d.shape]:0
    const y=t=>{
      const a=(t*d.hz/1000+phase)%1
      return 104-peak*([Math.sin(a*Math.PI*2),a<.5?1:-1,1-4*Math.abs((a+.25)%1-.5)][d.shape])*21/vs
    }
    let art=many(11,i=>line('M'+(40+46*i)+' 20v168',rule,.65))+many(9,i=>line('M40 '+(20+i*21)+'h460',rule,i===4?1.6:.65))
    const pts=list(Math.floor(ms*10*fs)+1,i=>[40+i*46/(ms*fs),y(i/fs)])
    if(locked)art+='<clipPath id="trace-bounds"><rect x="40" y="20" width="460" height="168"/></clipPath><g clip-path="url(#trace-bounds)">'+plot(list(1001,i=>[40+i*.46,y(i*.01*ms)]),rule,2,'stroke-dasharray="4 6"')+plot(pts,blue,2)+ (pts.length<80?pts.map(p=>dot(...p,3,blue)).join(''):'')+line('M40 '+(104-d.trig*21/vs)+'h460',orange,1.4,'stroke-dasharray="3 7"')+'</g>'
    else art+=txt(270,78,'等待触发',orange,22)
    const levels=pts.map(p=>p[1])
    const span=(Math.max(...levels)-Math.min(...levels))*vs/21
    return [art+txt(270,210,'横向 10 格 · '+fmt(ms*10)+' ms　/　纵向 8 格 · '+fmt(vs*8)+' V',ink),
      !locked?'触发电平要落在信号的高低值之间。':'每周期 '+fmt(1000/d.hz/ms)+' 格，换算后的参考峰峰值 '+fmt(peak*2)+' V，采样峰峰值 '+fmt(span)+' V。'+(peak>4*vs?'波形超出画面，增大每格伏数。':'')+(fs*1000<=2*d.hz?'采样点太稀，可能看到错误频率。':d.probe!==d.channel?'探头与通道衰减设置不一致。':'橙色虚线标出触发电平。')]
  })
  lab('logic','沿着时间轴读出一个字符',{
    code:select('发送端',['A · 0x41','B · 0x42','U · 0x55']),baud:select('解码波特率',['4800','9600','19200'],1),
    rate:select('采样率',['8 kSa/s','24 kSa/s','96 kSa/s','960 kSa/s'],2),
    fault:select('停止位',['正常拉高','故意拉低'])
  },d=>{
    const code=[65,66,85][d.code], rate=[8000,24000,96000,960000][d.rate]
    const {samples,signal,reads,byte,stop}=uart(code,[4800,9600,19200][d.baud],rate,d.fault)
    const x=t=>50+t*43.5
    const stripe=(i,bit)=>txt(x(i+.5),32,bit,ink,14)
    const art=stripe(0,'起始')+many(8,i=>stripe(i+1,'D'+i))+stripe(9,'停止')+
      line('M7 57'+many(10,i=>' H'+x(i)+'V'+(signal(i)?57:98))+' H485 V57H528',blue,3)+
      samples.map(([t,b])=>dot(x(t),b?121:144,rate>96000?.85:2,teal)).join('')+
      reads.map(([t,b],i)=>t>11?'':dot(x(t),167,4,orange)+txt(x(t),190,i===8?'S'+b:b,orange)).join('')+
      txt(270,213,'蓝线为原信号 · 绿点为采样 · 橙点为解码',ink,14)
    return [art,byte===undefined?'采样时错过了整个起始位。':'解码值 0x'+byte.toString(16).toUpperCase().padStart(2,'0')+'。'+(!stop?'停止位读到 0，帧格式不对。':byte!==code?'停止位看起来正常，字节却错了。检查两种速率。':'这一帧和发送值相符。')+(rate<19200?'采样太稀，不能依赖偶然正确的结果。':'')+(reads.some(([t])=>t>11)?'部分采样点已越出画面，后面按空闲高电平计算。':'')]
  })
  const initial=()=>({tool:0,heat:0,held:false,wet:false,removed:false,fail:'',tip:'先选工具和加热位置。'})
  lab('rework','两种不同的焊接任务',{
    tool:select('选择工具',['烙铁 · 补焊引脚','热风 · 拆下贴片']),
    target:select('加热位置',['只碰左侧','两处一起','只碰右侧']),
    air:select('热风气流',['轻柔','过强'])
  },d=>{
    if(d.prev!==d.tool){const keep=d.tool;Object.assign(d,initial(),{tool:keep,prev:keep})}
    const x=d.target===0?209:d.target===2?331:270
    const board=box(63,93,414,84,teal,'#38976f22')
    const pad=d.heat&1?'#feb457':'#acb2ba', pin=d.heat&2?'#feb457':ink
    const tx=[223,254,270][d.target], ty=[128,125,101][d.target]
    const art=d.tool?board+many(2,i=>box(174+122*i,105,70,58,ink,d.heat&(1<<i)?'#feb457':'#a9a9a9'))+
      (d.removed?'':box(206,112,128,43,ink,'#566473')+txt(270,141,'103','#fff'))+
      box(x-39,8,78,40)+many(3,i=>line(`M${x-22+i*22} 55q9 12 1 28`,orange))+txt(270,205,'左焊端　　　右焊端'):
      board+box(187,126,166,21,ink,pad)+box(260,79,20,79,ink,pin)+
      (d.wet?line('M225 123 Q254 120 255 93 M285 93Q286 120 315 123',rule,9):'')+
      line(`M${tx-81} ${ty-90}l50 56`,ink,15)+line(`M${tx-30} ${ty-34}L${tx} ${ty}`,orange,6)+
      txt(158,164,'焊盘',ink)+line('M172 155L191 144',ink)+txt(326,85,'元件脚',ink)+line('M293 86L280 96',ink)+
      txt(270,205,'左侧碰焊盘　·　中间碰交界处　·　右侧只碰引脚',ink,15)
    return [art,d.fail||d.tip]
  },{
    '加热':d=>{
      if(d.fail||d.removed)return
      d.heat=[1,3,2][d.target]
      if(d.tool&&d.air)d.fail='气流把邻近小件吹偏了。先复位，再试较小气流。'
      else d.tip=d.heat===3?'两处都已受热。'+(d.tool?'现在试着轻提。':'在接合处送锡。'):'只有一处受热。另一侧仍未准备好。'
    },
    '送锡':d=>{
      if(d.tool||d.fail){d.tip='热风拆件练习不需要送锡。';return}
      d.wet=d.heat===3
      d.tip=d.wet?'焊料已经润湿两侧。先移开焊丝，再移开热源。':'焊料没有润湿接合处。让焊盘和引脚一起受热。'
    },
    '轻提贴片':d=>{
      if(!d.tool||d.fail||d.removed){if(!d.tool)d.tip='先把工具切到热风。';return}
      if(d.heat===3){d.removed=true;d.tip='贴片已取下。移开热源，等板子冷却后再检查焊盘。'}
      else d.fail='还有焊端没松动。强行抬起可能拉掉铜箔，停止操作。'
    },
    '移开热源并冷却':d=>{d.heat=0;d.tip=d.wet||d.removed?'练习完成。放大检查焊盘、连锡和附近元件，再做断电通断检查。':'两处都已冷却，试着重新加热。'},
    '复位':d=>{const keep=d.tool;Object.assign(d,initial(),{tool:keep})}
  },initial())
  lab('field','两块平行金属板之间',{
    v:scale('左板电压',3,-5,5,.5,' V'),gap:scale('板间距',5,2,10,1,' mm'),
    pos:scale('从左走到右',40,5,95,1,'%'),sign:select('试探电荷',['正电荷','电子'])
  },d=>{
    const span=136+d.gap*26,x=270-span/2,y=x+span,at=x+span*d.pos/100
    const strength=d.v/d.gap, dir=Math.sign(strength)
    const force=dir*(d.sign?-1:1)
    const art=line(`M${x} 46v130M${y} 46v130`,blue,8)+txt(x,26,d.v+' V')+txt(y,26,'0 V')+
      (dir?many(5,i=>line(`M${x+12} ${55+i*28}H${y-12}m${dir>0?0:-span+24} 0l${-dir*7} -5m0 10l${dir*7} -5`,rule,2)):'')+
      dot(at,111,9,d.sign?blue:orange)+txt(at,116,d.sign?'−':'+','var(--page)',14)+
      (force?line(`M${270-force*22} 24h${force*44}l${-force*8} -6m0 12l${force*8} -6`,orange,3):'')+
      txt(270,205,'电势 '+fmt(d.v*(1-d.pos/100))+' V　｜　电场强度 '+fmt(Math.abs(strength)*1000)+' V/m')
    return [art,'忽略边缘效应，右板作为零点。'+(dir?'灰箭头表示电场，顶部橙箭头表示受力。此时'+(d.sign?'电子':'正电荷')+'受到的电场力向'+(force>0?'右':'左')+'。':'两板等势，板间电场为零。')+'拖动试探电荷只是在选测点。']
  })
  lab('energy','截住一段时间，看看能量去了哪儿',{
    v:scale('电源',3,1,6,.5,' V'),r:select('电阻',['100 Ω','330 Ω','1 kΩ']),t:scale('接通时间',2,0,10,.5,' s')
  },d=>{
    const r=[100,330,1000][d.r], joule=d.v*d.v/r*d.t, p=d.v*d.v/r
    return [flow(['电源',d.v+' V'],['电流',fmt(1000*d.v/r)+' mA'],[r+' Ω',fmt(p*1000)+' mW'])+
      line('M450 154v32H90v-32',rule)+
      line('M90 56H450',rule,5)+(d.t?line(`M90 56h${36*d.t}`,orange,5):'')+txt(270,29,fmt(d.t)+' 秒内转成热的能量　'+fmt(joule,4)+' J',orange,18),
      '在这个理想回路里，电源送出的能量都在电阻上转成热。电流不随时间累积，能量会。'+(p>.25?'已超过常见的 0.25 W 额定值，仅在模拟里观察。':'试着把电压加倍，保持时间不变。')]
  },{},{},{key:'t',title:'从零计时 10 秒',from:()=>0,at:(_,s)=>[Math.min(10,Math.floor(s*2)/2),s>=10]})
  lab('flux','转动线圈，看电压怎样换方向',{
    angle:scale('线圈法线与磁场的夹角',45,0,360,1,'°'),turns:scale('总匝数',50,1,100,1,' 匝'),
    speed:scale('此刻角速度',10,-20,20,1,' rad/s')
  },d=>{
    const a=d.angle*Math.PI/180, v=d.turns*.2*.01*Math.sin(a)*d.speed
    return [many(5,i=>line(`M23 ${42+32*i}h210l-8 -6m0 12 8-6`,rule))+
      `<g transform="rotate(${d.angle} 130 106)">${line('M130 26v160',blue,6)+line('M130 106h70l-8 -6m0 12 8-6',orange,3)}</g>`+
      txt(130,208,'磁场向右 · 橙色为法线')+cell(388,61,'每匝磁通量',fmt(2*Math.cos(a))+' mWb',blue,208)+cell(388,155,'感应电动势',fmt(v,3)+' V',orange,208),
      '线圈面积 0.01 m²，均匀磁场 0.2 T。角速度为零时，即使磁通量很大也没有感应电动势。换一个转动方向，符号会怎样？']
  },{'前进 15°':d=>d.angle=(d.angle+15)%360,'反向转':d=>d.speed=-d.speed,'停住':d=>d.speed=0},{},{
    key:'angle',title:'慢放一圈（¼ 速度）',from:d=>d.angle,
    at:(base,t,d)=>{
      const degrees=d.speed*t*45/Math.PI
      const done=!d.speed||Math.abs(degrees)>=360
      return [done?base:(base+Math.round(degrees)+360)%360,done]
    }
  })
  lab('cpu','给最小的计算机走一个时钟',{
    a:select('第一个数 A',['0','1']),b:select('加上 B',['0','1'],1),cin:select('低位进位',['0','1'])
  },d=>{
    const g=gate(d.a,d.b,d.cin)
    const art=flow(['输入 A ⊕ B',String(g.xor)],['进位　和',g.carry+'　'+g.sum],['两位寄存器',d.reg])+
      txt(270,28,'两只受控开关串联，'+(d.a&&d.b?'都导通':'至少有一只断开')+'　AND = '+(d.a&d.b))+
      txt(270,192,'第 '+d.step+' 拍　　下一条指令　'+(d.step%2?'输出寄存器':'加法结果写入'))
    return [art,'加法器随输入改变，时钟沿才让寄存器保存结果。输出窗 '+(d.out===null?'还没收到指令。':'上次读到 '+d.out+'。')+' 试着先写入，再改变 A，最后输出。']
  },{'下一拍':d=>{
    if(d.step%2)d.out=d.reg
    else {const g=gate(d.a,d.b,d.cin);d.reg=''+g.carry+g.sum}
    d.step++
  },'复位':d=>Object.assign(d,{step:0,reg:'00',out:null})},{step:0,reg:'00',out:null})
  lab('21','光敏电阻和滤波电容',{
    r:scale('遮光后阻值',30,1,100,1,' kΩ'),cap:select('S 对地电容',['无','10 μF'],1),t:scale('改变光照后',50,0,500,5,' ms')
  },d=>{
    const val=photo(d.r,d.t,10*d.cap), on=val.v>1.65
    return [flow(['固定上臂','10 kΩ'],['S 点',fmt(val.v,3)+' V'],['光敏下臂',d.r+' kΩ'])+
      led(270,180,on)+txt(270,29,'电源 3.3 V　　阈值 1.65 V'),
      '从 10 kΩ 突变到所选阻值。稳态 '+fmt(val.final,3)+' V，时间常数 '+fmt(val.tau)+' ms。'+(on?'S 高于阈值，灯亮。':'S 未超过阈值，灯灭。')+'理想比较器在等于阈值时按灭灯处理。']
  })
  lab('22','一次按键怎样变成一次动作',{
    t:scale('从上电开始',350,0,2000,10,' ms'),mode:select('主循环',['持续轮询','前 500 ms 忙等']),press:select('按下时长',['10 ms','80 ms','一直按住'],1)
  },d=>{
    const end=[260,330,2001][d.press],start=d.mode?500:250,t=d.t,accepted=end>start+20&&t>=start+20
    const bright=accepted?1:t<(d.mode?500:100)?0:Math.floor(Math.min(t,2000-t)*255/1000)/255
    return [line(`M40 49H97.5V89H${40+Math.min(end,2000)*.23}V49H500`,blue,3)+txt(164,26,'250 ms 按下 · 低电平有效')+
      line(`M${40+.23*t} 35v147`,orange)+led(446,139,bright>.02)+
      box(40,124,300,29,rule)+box(40,124,300*bright,29,blue,blue)+txt(210,184,'PWM 占空比 '+fmt(bright*100,1)+'%'),
      (accepted?'已连续检测到 20 ms 低电平，切到常亮。':'还没有确认新的按下，保持呼吸。')+' 旋钮调到最大，每 100 ms 采样，'+(t<500&&d.mode?'忙等中。':'当前读数对应的最近计划时刻是 '+(Math.floor(t/100)*100)+' ms。')]
  },{'前进 10 ms':d=>d.t=(d.t+10)%2010,'回到按下前':d=>d.t=240})
  lab('23','手机上那条记录还新鲜吗？',{
    elapsed:scale('让时间走过',4,0,60,1,' s'),wifi:select('手机到板子',['能访问','已断开']),
    sensor:select('测量状态',['每 5 秒一次','采样报错','采样任务停住']),clock:select('板上的时钟',['还没校准','已经校准'])
  },d=>{
    const n=d.sensor===2?0:Math.floor(d.elapsed/5)
    const age=d.elapsed-5*n, bad=d.sensor===1||age>=12
    const time=d.clock?new Date(Date.UTC(2026,0,1,10,0,d.elapsed)).toISOString().slice(11,19):'time not set'
    return [flow(['板上尝试','#'+(12+n)],['网络',d.wifi?'已断开':'能访问',d.wifi?orange:blue],['手机',d.wifi?'连接中断':bad?'NO DATA':'24.6 °C',d.wifi||bad?orange:blue])+
      txt(270,30,'板上时间　'+time)+txt(270,194,'最近一次采样尝试距今 '+age+' 秒'),
      (d.wifi?'这里显示请求超时后的结果。手机拿不到新回复，板子仍能独立工作。':bad?'板子还在回复。'+(d.sensor===1?'刚才的测量失败了，序号仍会更新。':'这一轮已过去至少 12 秒，旧的测量值不再有效。'):'这里假设室温没变。判断有没有重新量过，要看序号。')+(d.clock?'':'未校时也能取得采样序号。')]
  },{'再过 5 秒':d=>d.elapsed=Math.min(60,d.elapsed+5),'回到起点':d=>d.elapsed=0})
  function keyEvent(d) {
    if(d.left!==null) d.left=null
    else if(d.dice){ d.value=1+Math.floor(Math.random()*6);d.n++ }
    else d.left=10
  }
  lab('24','给小终端转一下旋钮',{
    pos:scale('旋钮读数',1600,0,4095),btn:select('手指状态',['松开','按住'])
  },d=>{
    if(d.btn&&!d.prev)keyEvent(d)
    d.prev=d.btn
    const timing=d.left!==null
    if(!timing){if(d.pos>2200)d.dice=true;else if(d.pos<1900)d.dice=false}
    const [label,hint]=timing?(d.left?['Left: '+d.left,'OK: stop']:['Done!','OK: reset']):d.dice?['Dice: '+(d.value||'–'),'OK: roll']:['Timer 10s','OK: start']
    return [box(65,23,340,154,rule,'#152736')+txt(235,87,label,'#9dded3',31)+txt(235,137,hint,'#fff',26)+led(470,100,d.left===0)+txt(270,207,'已掷 '+d.n+' 次　·　'+(d.btn?'按住':'松开')),
      timing?(d.left?'点「过一秒」走动时钟。按键可以取消计时，转动旋钮不会打断它。':'计时到了。按一次确认，看看现在选中了哪一页。'):'超过 2200 选骰子，低于 1900 回到计时器。停在中间时，沿用上一次的选择。按住不会连续触发。']
  },{'按一下再松开':d=>{if(!d.btn)keyEvent(d);d.btn=0},'过一秒':d=>{if(d.left>0)d.left--},'过十秒':d=>{if(d.left>0)d.left=0}},{value:0,left:null,n:0,dice:false})
  lab('25','从接线图追到铜箔',{
    pin:select('开关接点',['COM 与 NC','COM 与 NO']),lid:select('抽屉状态',['拉开','推到底']),
    track:select('检查线段',['供电去程','从开关回来','限流电阻到灯','返回地'])
  },d=>{
    const on=d.pin===d.lid
    return [box(18,16,504,180,teal,'#5da37919')+
      ['M76 77V48H188V77','M188 143H285','M365 143H429','M471 139V176H74V143'].map((p,i)=>line(p,i===d.track?orange:teal,i===d.track?8:4)).join('')+
      txt(76,108,'J1')+txt(188,108,'J2')+txt(325,107,'R1')+txt(450,83,'D1')+
      many(2,i=>dot(76,77+i*66,9)+dot(188,77+i*66,9))+box(282,127,86,32)+txt(325,150,'330 Ω')+led(450,141,on)+
      txt(270,211,['J1.1 → J2.1','J2.2 → R1.1','R1.2 → D1.2','D1.1 → J1.2'][d.track],orange),
      (on?'灯亮。':'灯灭。')+' J2 两个焊盘要接到外面的开关。铜箔只表示连接关系，不能按这张示意图制板。']
  })
  lab('26','醒两秒，睡五十八秒',{
    sec:scale('每分钟工作',2,1,60,1,' s'), sleep:scale('整板休眠电流',.5,0,10,.1,' mA'),cap:scale('可用容量',1000,100,3000,5,' mAh')
  },d=>{
    const {avg,hours}=power(d.sec,d.sleep,d.cap), x=40+d.sec/60*460,h=165-1.55*d.sleep
    return [line('M40 28v137h460',rule)+line(`M40 41H${x}V${h}H500`,blue,3)+
      line(`M40 ${165-1.55*avg}H500`,orange,2,'stroke-dasharray="5 5"')+txt(270,27,'工作 80 mA　　休眠 '+d.sleep+' mA')+
      txt(270,205,'0　　　　15　　　　30　　　　45　　　　60 s'),
      '平均 '+fmt(avg,3)+' mA（橙线），估算 '+fmt(hours,1)+' 小时。假设容量和电流都折算到同一供电端，未计启动尖峰、自放电和温度。']
  })
})()
