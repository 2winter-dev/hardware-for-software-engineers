/* A stepped clock. Board uptime, time since sync and sample age are independent. */
;(() => {
  'use strict'
  const epoch=Date.UTC(2026,11,31,23,59,53)
  function log(s,line) {
    s.log.push(line)
    if(s.log.length>6) s.log.shift()
  }
  function phase(s) {
    if(s.sync===null) return 'WAIT'
    return s.current&&s.online&&s.t-s.sync<5400 ? 'SYNC' : 'HOLD'
  }
  function room(s) {
    return s.valid&&s.t-s.last<12?'23.6 C  48.2 %RH':'NO DATA'
  }
  function screen(s) {
    const time=new Date(epoch+s.wall*1000).toISOString()
    const known=s.sync!==null
    return [(known?time.slice(0,10):'----------')+'  WIFI '+(s.online?'UP':'DOWN'),
      known?time.slice(11,19):'--:--:--',phase(s),room(s)]
  }
  function paintStatus(s){
    const state=phase(s)
    if(state!==s.shown){log(s,'CLOCK '+state);s.shown=state}
  }
  function sample(s) {
    if(s.mode==='stop'||(s.last!==null&&s.t-s.last<5))return
    s.last=s.t
    s.valid=s.mode==='ok'
    if(!s.valid)log(s,s.mode==='bad'?'SENSOR CRC':'SENSOR I2C')
    log(s,'SAMPLE #'+(++s.seq)+' '+room(s))
  }
  function boot(mode='ok',wall=0) {
    const s={t:0,wall,online:false,current:false,sync:null,retry:0,last:null,mode,seq:0,log:[],valid:false}
    paintStatus(s);log(s,'JOIN');sample(s)
    return s
  }
  function act(s,cmd){
    if(cmd==='network'){
      s.online=!s.online;s.current=false;s.retry=s.t
      log(s,s.online?'WIFI UP':'WIFI DOWN')
    }else if(cmd==='sync'&&s.online){
      s.sync=s.t;s.current=true;log(s,'SNTP OK')
    }else if([1,5,5400].includes(cmd)){
      for(let i=0;i<cmd;i++){
        s.t++;s.wall++
        if(!s.online&&s.t-s.retry>=15){s.retry=s.t;log(s,'RETRY')}
        sample(s);paintStatus(s)
      }
    }
    paintStatus(s)
    return s
  }
  const start=()=>act(act(boot(),'network'),'sync')
  if(typeof document==='undefined'){
    if(typeof module!=='undefined')module.exports={boot,act,screen,start,room,phase}
    return
  }
  const q=id=>document.getElementById('cw-'+id)
  // Hand-set 5 x 7 dot glyphs. Cell spacing and line origins match Clock.ino.
  const font={
    0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],
    3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
    6:[7,8,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,2,28],
    A:[14,17,17,31,17,17,17],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],
    F:[31,16,16,30,16,16,16],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],
    L:[16,16,16,16,16,16,31],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
    P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],
    T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],W:[17,17,17,21,21,21,10],
    Y:[17,17,10,4,4,4,4],'%':[25,25,2,4,8,19,19],'-':[0,0,0,31],
    ':':[0,4,4,0,4,4],'.':[0,0,0,0,0,6,6]
  }
  function draw([date,hour,state,room]){
    const c=q('panel').getContext('2d')
    if(!c){q('speech').classList.remove('cw-alt');return}
    c.clearRect(0,0,640,160)
    function row(text,x,y,m){
      for(const char of text){
        ;(font[char]||[]).forEach((bits,j)=>{
          for(let i=0;i<5;i++)if(bits&(16>>i)){
            for(let a=0;a<m;a++)for(let b=0;b<m;b++)c.fillRect((x+m*i+a)*5,(y+m*j+b)*5,4.5,4.5)
          }
        })
        x+=6*m
      }
    }
    c.fillStyle='#9fefff'
    row(date,0,0,1);row(room,0,24,1)
    c.fillStyle='#e0fbff'
    row(hour,0,8,2)
    c.fillStyle='#a9f6eb'
    row(state,101,12,1)
  }
  let s=start()
  function render(){
    const lines=screen(s)
    draw(lines)
    q('speech').textContent=lines.join('，')
    q('age').textContent='开机 '+s.t+' 秒 · 采样 '+s.seq+' 次'
    q('net').textContent=s.online?'断开 Wi-Fi':'连上 Wi-Fi'
    q('sync').disabled=!s.online
    q('log').textContent=s.log.join('\n')
    const reason=s.sync===null?(s.online?'已连上 Wi-Fi，等时间服务器回答。':'还没对过时，先连上 Wi-Fi。'):
      !s.online?'断网了，板子靠自己继续走时。':!s.current?'网络恢复了，还得等这次连接的第一次校时。':
      phase(s)==='SYNC'?'这次连接收到过时间。试试断网，再让时间走五秒。':'至少 90 分钟没再校时了，程序保留走时，标为 HOLD。'
    let status=s.last===null?'尚未采样。':!s.valid?'这一轮采样失败，保留序号，撤下数字。':
      s.t-s.last>=12?'这次读数已满 12 秒，不再显示。':s.t===s.last?'刚刚测过温湿度。':'温湿度是 '+(s.t-s.last)+' 秒前的读数。'
    if(s.mode==='stop')status+='采样已暂停。'
    else status+='再过 '+Math.max(1,5-(s.t-s.last))+' 秒尝试下一轮。'
    q('help').textContent=reason+status
  }
  q('net').onclick=()=>{act(s,'network');render()}
  q('sync').onclick=()=>{act(s,'sync');render()}
  q('off').onclick=()=>{s=boot(s.mode,s.wall);render()}
  q('reset').onclick=()=>{s=start();q('sense').value='ok';render()}
  q('sense').onchange=e=>{s.mode=e.target.value;render()}
  document.querySelectorAll('[data-secs]').forEach(b=>b.onclick=()=>{act(s,b.dataset.secs==='90m'?5400:Number(b.dataset.secs));render()})
  q('save').onclick=()=>{
    const a=document.createElement('a')
    const text=['比熊工坊 · 模拟时钟观察记录（非实测）',q('age').textContent,...screen(s),q('help').textContent,
      '模拟串口最近六行',...s.log,'我改变了什么？','实物上看到了什么？','下次只改哪一项？',''].join('\n')
    a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
    a.download='clock-simulation-'+s.t+'s.txt';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  render()
  const pins=document.getElementById('clock-pins')
  const all=sel=>Array.from(pins.querySelectorAll(sel))
  function locate(b){
    all('[data-signal]').forEach(p=>p.setAttribute('aria-pressed',p.dataset.signal===b.dataset.signal?'true':'false'))
    q('explain').textContent=all('[data-hint]').find(p=>p.dataset.signal===b.dataset.signal).dataset.hint
  }
  const jobs=[['GND','先找共同的地线。'],['VIN','开发板 3V3 要给哪两个孔供电？'],
    ['SDA','GPIO21 负责传数据。'],['SCL','GPIO22 发出时钟信号。'],['RST','最后，从 GPIO19 接一根复位线到屏幕。']]
  let step=-1
  const normal=()=>step===-1
  const quiz=q('quiz'),next=q('next'),ask=q('ask')
  function begin(n){
    step=n
    next.hidden=true
    ask.hidden=normal()
    quiz.textContent=normal()?'试着自己接':'返回查线'
    quiz.setAttribute('aria-pressed',String(!normal()))
    pins.querySelector('.cw-keys').hidden=!normal()
    if(normal())return locate(all('[data-signal="SDA"]')[0])
    all('[data-signal]').forEach(p=>p.setAttribute('aria-pressed','false'))
    ask.textContent=(step+1)+' / 5　'+jobs[step][1]
    q('explain').textContent=step===4?'只点一个孔。两块板都有 RST，想清楚这根线要控制谁。':'在两张实拍上各点一个孔。整个练习都在断电状态下进行。'
  }
  function tryPin(b){
    if(normal())return locate(b)
    if(!next.hidden||!b.classList.contains('cw-dot'))return
    const signal=b.dataset.signal
    if(signal!==jobs[step][0]){
      const hint=all('[data-hint]').find(p=>p.dataset.signal===signal).dataset.hint
      q('explain').textContent='你点的是 '+b.getAttribute('aria-label')+'。'+hint+'再试一下。'
      return
    }
    b.setAttribute('aria-pressed','true')
    if(all('.cw-dot[data-signal="'+signal+'"][aria-pressed=false]').length){
      q('explain').textContent='找到了 '+signal+'。再去另一块板上找它的同伴。'
      return
    }
    locate(b)
    next.hidden=false
    next.textContent=step===4?'完成练习，回到查线':'下一根线 →'
    if(step===4)q('explain').textContent+=' 五组都找对了。实物上电前还要逐条检查接线。'
  }
  quiz.onclick=()=>begin(normal()?0:-1)
  next.onclick=()=>begin(step===4?-1:step+1)
  all('[data-signal]').forEach(b=>{
    b.onclick=()=>tryPin(b)
    b.onpointerenter=e=>{if(normal()&&e.pointerType==='mouse')locate(b)}
    b.onfocus=()=>{if(normal())locate(b)}
  })
  begin(-1)
})()
