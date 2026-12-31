import {lesson} from './lesson.mjs';
import {advance} from './transient.mjs';
import {collisions} from './clearance.mjs';
import {clock,celsius,timeBar,scope,timeline} from './timeline.js';
import {solve,net} from './dc.mjs';
import {tools,colors,ratings,validHole,meters,polarized,clone,MAX_PARTS,presets,makePart,preset,validate,resistance,sweep} from './kit.mjs';
import {drawFlat,glyph} from './panel2d.js';
import {bench3d} from './bench3d.js';

const root=document.getElementById('dc-lab');
const $=s=>root.querySelector(s);
const all=s=>[...root.querySelectorAll(s)];
const number=(v,places=4)=>Number(v.toPrecision(places)).toString();
function unit(v,name){
  if(!Number.isFinite(v))return '—';
  const a=Math.abs(v);
  const [factor,prefix]=a>=1e6?[1e6,'M']:a>=1000?[1000,'k']:a<1e-12?[Infinity,'']:a<1e-6?[1e-9,'n']:a<.001?[1e-6,'µ']:a<1?[.001,'m']:[1,''];
  return number(v/factor)+' '+prefix+name;
}
const volts=v=>unit(v,'V'),amps=i=>unit(i,'A'),watts=p=>unit(p,'W');
const labels={body:'外壳碰撞',rotor:'扇叶受阻',burned:'烧毁开路',hot:'高温',stall:'电机堵转',overvoltage:'超过耐压',flyback:'感应过压',backfeed:'电流倒灌',surge:'浪涌',short:'短路',reverse:'反向越限',overload:'过载',meter:'检查电流档',bypass:'旁路',limited:'电源限流',floating:'悬空',open:'开路',breakdown:'反向稳压',blocked:'未导通',ballast:'检查限流',parallel:'分流风险',polarity:'反接'};
const demo=new URLSearchParams(location.search).get('demo');
let guided=demo==='guide',tip=null;
const part=new URLSearchParams(location.search).get('part');
const single=!demo && Object.hasOwn(tools,part) && !!tools[part][1];
const initial=guided||single?'empty':Object.hasOwn(presets,demo)?demo:'lamp';
let circuit=preset(initial), running=false, selected='', tool='select', first='', moving='', result=null;
let lastSample=null, probe=null, view='3d', flow=true, message='',currentDemo=initial;
if(single){
  const axial=['resistor','wire','diode','zener','switch'].includes(part);
  const component=makePart([],part,axial?'c5':'e9',axial?'c12':'f9');
  circuit.parts.push(component);
  currentDemo='custom';
  selected=component.id;
}
const undo=[],redo=[];
const describe=p=>p.id+' · '+(p.kind==='resistor'?unit(p.value,'Ω'):p.kind==='capacitor'?p.value+' µF':tools[p.kind][0]);
const toolNames=Object.keys(tools);
const header=`<div class="dc-menu">
  <label>电路<select id="dc-demo" aria-label="打开示例电路"><option value="guide">跟着接第一盏灯</option>${Object.entries(presets).map(([k,[label]])=>`<option value="${k}">${label}</option>`).join('')}<option value="custom" disabled>自定义接线</option></select></label>
  <button data-do="undo" title="撤销上一步">↶ 撤销</button><button data-do="redo" title="恢复上一步">↷ 重做</button>
  <select id="dc-analysis" aria-label="仿真模式"><option value="steady">直流稳态</option><option value="timed">随时间变化</option></select>
  <span class="dc-gap"></span><button data-do="save">导出接线</button><button data-do="load">导入</button>
  <input type="file" accept=".json,application/json" hidden>
  <button data-do="clear">清空</button><button data-do="focus">铺满窗口</button>
</div>`;
const supply=`<div class="dc-power">
  <div class="dc-control"><label>电压 <input id="dc-volts" type="number" min="0" max="12" step="0.1" inputmode="decimal" aria-label="电源设定电压 V"> V</label>
  <label>限流 <input id="dc-limit" type="number" min="1" max="1000" step="1" inputmode="numeric" aria-label="电源限流 mA"> mA</label></div>
  <div class="dc-live"><b id="dc-mode"></b><span>端电压 <output id="dc-v"></output></span><span>总电流 <output id="dc-i"></output></span></div>
  <button data-do="run" id="dc-run"></button>
</div>`;
const board=`<div class="dc-work">
  <aside class="dc-palette" aria-label="元件与工具">
   ${toolNames.map((k,i)=>(i===1?'<div>元件</div>':k==='voltmeter'?'<div>万用表</div>':'')+`<button type="button" data-tool="${k}" title="${tools[k][2]}">${glyph(k)}<span>${tools[k][0]}</span></button>`).join('')}
  </aside>
  <div class="dc-center">
    <section id="dc-lesson" aria-label="跟着接第一盏灯" hidden>
      <div><div role="status" aria-atomic="true"><b></b><span></span></div>
        <button data-do="assist"></button><button data-do="leave">退出引导</button></div>
      <progress max="7" value="0" aria-label="接线进度"></progress>
    </section>
    <div class="dc-cam"><button data-view="3d">3D</button><button data-view="flat">平面</button>
      <button data-camera="plan">俯视</button><button data-camera="home">复位</button>
      <button data-camera="out" aria-label="缩小">−</button><button data-camera="in" aria-label="放大">＋</button>
      <button data-do="flow" aria-pressed="true">电流方向</button></div>
    <div class="dc-stage"><div id="dc-space"></div><div id="dc-plane" hidden></div>
      <span id="dc-badge" hidden></span><span id="dc-hover" hidden></span><span id="dc-warning" hidden></span>
    </div>
    <div class="dc-guide"><div id="dc-help" role="status"></div>
      <form id="dc-connect" autocomplete="off">
        <label><span>脚 1</span><input name="a" aria-label="第一孔" maxlength="3" placeholder="a2" autocapitalize="off" spellcheck="false"></label>
        <label><span>脚 2</span><input name="b" aria-label="第二孔" maxlength="3" placeholder="f9" autocapitalize="off" spellcheck="false"></label>
        <button type="submit">放置</button><button type="button" data-do="cancel">取消</button>
      </form>
    </div>
  </div>
  <aside class="dc-detail" aria-label="检查面板">
    <div class="dc-box"><div class="dc-head">仪表读数 <small>直流</small></div><div id="dc-meters"></div><div id="dc-switches"></div></div>
    <div class="dc-box"><div class="dc-head">元件属性 <small id="dc-count"></small></div><div id="dc-inspector"></div></div>
    <div class="dc-box dc-diag"><div class="dc-head">电路检查 <small id="dc-qty"></small></div><div id="dc-alerts" aria-live="polite"></div></div>
    ${scope}
    <div class="dc-box" id="dc-sweep" hidden>
      <div class="dc-head">总电流曲线 <small id="dc-scale"></small></div>
      <div id="dc-trace"></div>
      <input type="range" min="0" max="12" step="0.1" id="dc-slide" aria-label="扫描电源设定电压">
      <div class="dc-axis">0 V <b id="dc-now"></b> 12 V</div>
      <small id="dc-cross"></small>
    </div>
  </aside>
</div>`;
root.innerHTML=header+supply+timeBar+board+`<div class="dc-data">
  <div class="dc-title"><strong>支路读数</strong><span>以第一孔 → 第二孔为正方向</span>
  <button data-do="sample">记下读数</button><button data-do="forget" hidden>清除对照</button></div>
  <div id="dc-saved"></div><div class="dc-scroll"><table><thead><tr><th>编号 / 元件</th><th>两脚孔位</th><th>电压差</th><th>电流</th><th>端口功率</th><th>温度</th><th>操作</th></tr></thead><tbody></tbody></table></div>
  <div id="dc-balance"></div>
</div><div class="dc-foot">负功率表示元件向外送电。温度和失效时间是模型估算，故障接法只在网页里试。<a href="#lab-4">查看参数与适用范围 →</a></div>`;

let model;
try{model=bench3d($('#dc-space'),{onHole,onPart,onHover})}catch(e){console.warn('无法启动三维视图',e)}
if(!model){
  view='flat';
  $('[data-view="3d"]').disabled=true;
  $('#dc-space').replaceChildren();
}
const current=()=>circuit.parts.find(p=>p.id===selected);
const slot=h=>circuit.parts.find(p=>p.id!==moving&&(p.a===h||p.b===h));
function onHover(hole){
  watchedHole=hole;
  const hover=$('#dc-hover');
  hover.hidden=!hole;
  if(!hole)return;
  const line=net(hole),part=circuit.parts.find(p=>p.a===hole||p.b===hole);
  const group=({N:'负轨',P:'正轨'})[line]||((line[0]==='T'?'上':'下')+line.slice(1)+' 列');
  const v=result?.unreliableNodes.includes(line)?null:result?.nodes[line];
  hover.textContent=hole+' · '+group+(part?' · '+part.id:'')+(result?' · '+(v==null?'悬空':volts(v)):'');
}
function resetTool(){
  tool='select';first=moving=selected='';probe=null;message='';$('#dc-connect').reset();
}
const labTrace=timeline($,unit);
const needsTime=()=>circuit.parts.some(p=>p.kind==='capacitor'||p.kind==='motor');
let timed=needsTime()||initial==='burn',paused=false,physics=null,powered=true,frame=0,stamp=0;
let collisionsNow=[],layoutKey='',physicsError='',lastFaults='',watchedHole='';
let speed=initial==='motor' ? .1 : 1;
const blocked=new Set();
function layout(){
  const key=JSON.stringify(circuit.parts);
  if(key===layoutKey)return;
  layoutKey=key;
  collisionsNow=collisions(circuit.parts);
  blocked.clear();
  for(const clash of collisionsNow)for(const id of clash.blocked)blocked.add(id);
}
const impossible=()=>collisionsNow.some(hit=>hit.kind==='body');
function stop(){
  running=paused=false;physics=null;result=null;powered=true;
  cancelAnimationFrame(frame);frame=stamp=0;physicsError='';
  labTrace.clear();
}
function stepTime(seconds){
  // Capture the electrical inrush even if a render frame is much longer.
  const parts=blocked.size?circuit.parts.map(p=>blocked.has(p.id)?{...p,stalled:true}:p):circuit.parts;
  const motor=parts.some(p=>p.kind==='motor');
  const input={...circuit,parts,powered};
  if(!seconds && physics?.signature===JSON.stringify([powered,input.volts,input.limit,parts]))return;
  let remaining=seconds;
  do{
    const t=physics?.time||0;
    const max=motor&&t<.004 ? .0002 : motor&&t<.05 ? .004 : seconds>.1 ? .04 : .1;
    const h=Math.min(max,remaining);
    const step=advance(input,physics,h);
    if(!step.ok){
      stop();physicsError=step.error;
      return;
    }
    physics=step.state;result=step.result;
    labTrace.record(physics,result);
    remaining-=h;
  }while(remaining>1e-10);
}
function animate(now){
  frame=0;
  if(!running||!timed||paused||document.hidden)return;
  if(!stamp)stamp=now;
  const elapsed=(now-stamp)/1000;
  if(elapsed>=.039){
    stamp=now;
    stepTime(Math.min(.25,speed*elapsed));
    if(!running)return render();
    paint(true);
  }
  frame=requestAnimationFrame(animate);
}
function schedule(){
  const play=timed&&running&&!paused&&!document.hidden;
  if(play&&!frame){stamp=0;frame=requestAnimationFrame(animate)}
  if(!play){cancelAnimationFrame(frame);frame=stamp=0}
}
document.addEventListener('visibilitychange',schedule);
function controls(){
  $('#dc-timebar').hidden=!timed;
  $('#dc-analysis').value=timed?'timed':'steady';
  $('#dc-analysis option[value=steady]').disabled=needsTime();
  $('#dc-speed').value=String(speed);
  $('[data-do=pause]').disabled=!running;
  $('[data-do=pause]').textContent=paused?'继续':'暂停';
  $('[data-do=disconnect]').disabled=!running;
  $('[data-do=disconnect]').textContent=powered?'切断输出':'接通输出';
  $('[data-do=disconnect]').setAttribute('aria-pressed',!powered);
  $('[data-do=reset]').disabled=!physics&&!physicsError;
  $('#dc-run').disabled=impossible();
  for(const b of all('[data-step]'))b.disabled=impossible();
  root.dataset.paused=String(paused);
  schedule();
}
function playStep(seconds){
  if(!timed||impossible())return;
  if(!running){
    const id=selected;resetTool();selected=id;running=true;physicsError='';labTrace.configure(circuit.parts);
    stepTime(0);
  }
  if(running){paused=true;stepTime(seconds)}
  render(false);
}
function status(p){
  const s=physics?.parts[p.id];
  if(!s)return '';
  const values=[];
  if(s.burned)values.push('烧毁 · 已开路');
  if(s.kind==='capacitor')values.push('储能 '+unit(s.energy,'J'));
  if(s.kind==='motor')values.push(Math.round(s.rpm)+' rpm','反电动势 '+volts(s.backEmf),'绕组峰值 '+amps(s.peakCurrent));
  if(s.temp!=null)values.push(celsius(s.temp),'发热 '+watts(s.heat));
  return values.join(' · ');
}
function liveBadge(){
  const card=$('#dc-badge');
  const id=labTrace.channel(),p=physics?.parts[id];
  card.hidden=!p;
  if(!p)return;
  const txt=[id];
  if(p.burned)txt.push('已烧毁');
  if(p.kind==='motor')txt.push(Math.round(p.rpm)+' rpm');
  if(p.kind==='capacitor')txt.push(volts(p.voltage),unit(p.energy,'J'));
  if(p.temp!=null)txt.push(celsius(p.temp));
  if(!['motor','capacitor'].includes(p.kind))txt.push(watts(result.branches[id].p));
  card.textContent=txt.join('  ·  ');card.dataset.hot=String(p.burned||p.temp>=80);
}


function snapshot(){return {data:clone(circuit),name:currentDemo,timed,speed,guided}}
function change(edit,keepPower=false,demoName='custom'){
  const next=clone(circuit);
  edit(next);
  const checked=validate(next);
  undo.push(snapshot()); if(undo.length>80)undo.shift();
  redo.length=0;
  currentDemo=demoName;
  circuit=checked;
  if(!keepPower)stop();
  if(needsTime())timed=true;
  probe=null; message='';
}
function history(from,to){
  if(!from.length)return;
  to.push(snapshot());
  ({data:circuit,name:currentDemo,timed,speed,guided}=from.pop());
  stop();resetTool();render();
}
function setCircuit(data,name='custom',mode=''){
  change(next=>Object.assign(next,data),false,name);
  guided=name==='guide';
  if(guided)model?.camera('plan');
  timed=needsTime()||name==='burn'||mode==='timed';
  speed=name==='motor' ? .1 : 1;
  lastSample=null;
  resetTool();render();
}
function note(text){message=text;help()}
function pick(k,move=''){
  const cut=running&&k!=='select';
  if(cut)stop();
  resetTool();tool=k;moving=move;selected=move;
  if(cut)message=timed?'本次仿真已结束，储能和温度已重置。':'已断电。';
  render();
}
function onPart(id){
  if(tool!=='select'||!circuit.parts.some(p=>p.id===id))return;
  resetTool();selected=id;render();
}
function onHole(h){
  if(!validHole(h))return;
  if(tool==='select'){
    if(slot(h))return onPart(slot(h).id);
    selected='';first=h;render();onHover(h);
    note('已标出 '+h+' 所在的一组孔。选一种元件，依次点两只脚的孔位。');
    return;
  }
  if(!first){
    if(tool!=='ohm'&&slot(h))return note(h+' 已插了 '+slot(h).id+'，请换同组的空孔。');
    first=h;probe=null;message='';$('#dc-connect input[name=a]').value=h;
    render();
  }else connect(first,h);
}
let sound;
function beep(){
  // A single short meter beep, only after a user-initiated continuity check.
  try{
    sound??=new AudioContext();
    const osc=sound.createOscillator(),gain=sound.createGain(),t=sound.currentTime;
    osc.frequency.value=1700;
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.035,t+.006);
    gain.gain.setValueAtTime(.035,t+.095);gain.gain.linearRampToValueAtTime(0,t+.12);
    osc.connect(gain);gain.connect(sound.destination);osc.start();osc.stop(t+.12);
  }catch{/* The visual reading is also available on muted devices. */}
}
function connect(a,b){
  if(!validHole(a)||!validHole(b))return note('孔号用字母和列号，例如 a3、f12、p1 或 n17。');
  if(tool==='ohm'){
    probe={a,b,...resistance(circuit.parts,a,b)};
    if(probe.value<=30)beep();
    first='';message='';$('#dc-connect').reset();render();return;
  }
  if(a===b)return note('两只脚不能插进同一个孔，请换一个。');
  const occupied=[a,b].find(h=>slot(h));
  if(occupied)return note(occupied+' 已插了 '+slot(occupied).id+'，请换个空孔。');
  if(!moving&&circuit.parts.length>=MAX_PARTS)return note('已放满 48 件，请先拆下一件。');
  let id;
  const teaching=guided&&!moving;
  change(c=>{
    let p=c.parts.find(x=>x.id===moving);
    if(p)Object.assign(p,{a,b});
    else{
      const option=tool==='wire'?(net(a)==='P'||net(b)==='P'?0:net(a)==='N'||net(b)==='N'?1:2):tool==='switch'?1:undefined;
      p=makePart(c.parts,tool,a,b,option);c.parts.push(p);
    }
    id=p.id;
  });
  resetTool();selected=id;
  if(teaching){
    layout();
    const next=nextTip();
    if(next.kind){tool=next.kind;selected=''}
  }
  render();
  note(id+' 已接到 '+a+' 和 '+b+'。'+(net(a)===net(b)?'两脚在同一组，元件两端没有压差。':guided?'':'可修改属性，或继续选下一件。'));
}
function help(){
  const form=$('#dc-connect'),placing=tool!=='select';
  form.hidden=!placing;
  const labels=meters(tool)||tool==='ohm'?['红笔','黑笔']:polarized(tool)?['阳极 +','阴极 −']:['脚 1','脚 2'];
  all('#dc-connect label span').forEach((s,i)=>s.textContent=labels[i]);
  $('button[type=submit]').textContent=tool==='ohm'?'测量':moving?'移到这里':'放置';
  const desc=placing?tools[tool][2]:(current()?describe(current())+' · '+tools[current().kind][2]:presets[currentDemo]?.[1]||tools.select[2]);
  const tip=placing?(first?first+' → 请点第二孔。':'点两孔或填孔号。'):'';
  const guide=$('#dc-help');
  guide.textContent=(message?message+' ':'')+(moving?'移动 '+moving+'。':'')+tip+(!message||placing?desc:'');
  if(!model&&!placing)guide.textContent+=' 当前设备未开启 WebGL 2，平面接线仍可使用。';
}
function inspect(){
  const p=current(), q=$('#dc-inspector');
  $('#dc-count').textContent=circuit.parts.length+' / '+MAX_PARTS;
  if(!p){
    q.innerHTML=`<div class="dc-muted">${tool==='select'?'点板上的元件或下方的编号，查看参数和两脚的位置。':'正在使用'+tools[tool][0]+'。'+tools[tool][2]}</div>`;return;
  }
  const branch=result?.branches[p.id];
  const settings={
    resistor:()=>`<div class="dc-values"><label>阻值 Ω<input id="dc-r" type="number" min="1" max="10000000" step="1" value="${p.value}"></label>
      <label>额定功率<select id="dc-w">${ratings.map(w=>`<option value="${w}" ${p.watts===w?'selected':''}>${w} W</option>`).join('')}</select></label></div>
      <div class="dc-quick">${[100,220,330,1000,10000].map(v=>`<button data-ohms="${v}">${v>=1000?v/1000+'k':v}</button>`).join('')}</div>`,
    capacitor:()=>`<div class="dc-values"><label>电容量 µF<input type="number" id="dc-cap" min="1" max="10000" step="1" value="${p.value}"></label><label>耐压<select id="dc-rating">${[6.3,10,16,25].map(v=>`<option value="${v}" ${p.rating===v?'selected':''}>${v} V</option>`).join('')}</select></label></div>`,
    motor:()=>`<div class="dc-values"><label>负载 %<input id="dc-load" type="number" min="0" max="100" step="1" value="${p.load}"></label>
      <button data-do="stall" ${blocked.has(p.id)?'disabled':''}>${blocked.has(p.id)?'扇叶受阻':p.stalled?'松开转轴':'模拟堵转'}</button></div>`,
    wire:()=>`<div class="dc-colors">${colors.map((color,i)=>`<button data-color="${i}" style="--wire:${color}" aria-pressed="${color===p.color}" aria-label="${['红','黑','蓝','绿','黄','紫'][i]}色线"></button>`).join('')}</div>`,
    switch:()=>`<button data-switch="${p.id}">${p.closed?'断开':'合上'}开关</button>`,
  };
  const [a,b]=meters(p.kind)?['红','黑']:polarized(p.kind)?['阳','阴']:['',''];
  q.innerHTML=`<div class="dc-name"><strong>${p.id}　${tools[p.kind][0]}</strong><span>${a} ${p.a} → ${b} ${p.b}</span></div>
    ${branch?`<div class="dc-reading">${branch.v==null?'悬空':volts(branch.v)} · ${amps(branch.i)} · ${watts(branch.p)}</div>`:''}
    ${timed?`<div id="dc-physical">${status(p)}</div>`:''}
    ${settings[p.kind]?.()||''}
    <div class="dc-edit"><button data-do="move">换孔</button><button data-do="flip">交换两脚</button><button data-remove="${p.id}">拆下</button></div>`;
}
function instrument(live=false){
  if(!live){
  $('#dc-switches').innerHTML=circuit.parts.filter(p=>p.kind==='switch').map(p=>
    `<button data-switch="${p.id}" aria-pressed="${p.closed}"><i></i>${p.id} · ${p.closed?'已合上，点此断开':'已断开，点此合上'}</button>`).join('');
  }
  const list=circuit.parts.filter(p=>meters(p.kind));
  const e=$('#dc-meters');
  if(!live)e.innerHTML='';
  if(tool==='ohm'){
    const reading=!probe?'等待两支表笔':probe.error?'不能确定':probe.value===Infinity?'OL · 超过 10 MΩ 或开路':unit(probe.value,'Ω')+(probe.value<=30?' · 通':' · 不鸣响');
    e.innerHTML=`<div class="dc-display">${probe?probe.a+' ↔ '+probe.b:'Ω'} <b>${reading}</b></div>
      <small>断电测试 · 0.6 V / 100 µA，≤ 30 Ω 算通。含半导体时只表示本档表观值。</small>`;
    return;
  }
  for(const p of list){
    const b=result?.branches[p.id],isV=p.kind==='voltmeter';
    const reading=!b?'—':isV?(b.v==null?'悬空':volts(b.v)):(Math.abs(b.i)>.2000000001?'OL':amps(b.i));
    if(live){e.querySelector('[data-id='+p.id+'] b').textContent=reading;continue}
    e.innerHTML+=`<button data-id="${p.id}" class="dc-display"><span>${p.id}　${p.a} → ${p.b}</span><b>${reading}</b></button>`;
  }
  if(!live&&!list.length)e.innerHTML='<span class="dc-muted">选电压档并联测压，选电流档串联测流。</span>';
}


function diagnosis(error){
  const mechanical=collisionsNow.map(c=>({...c,code:c.kind,level:c.kind==='body'?'danger':'warn'}));
  const issues=[...mechanical,...(result?.issues||[])].sort((a,b)=>
    (a.level==='danger'?0:1)-(b.level==='danger'?0:1));
  const key=JSON.stringify([error,!!result,issues,powered,timed]);
  if(key===lastFaults)return;
  lastFaults=key;
  const box=$('#dc-alerts'),warn=$('#dc-warning');
  const worst=issues[0];
  $('#dc-qty').textContent=issues.length?issues.length+' 条':result?'已计算':'';
  warn.hidden=!worst;
  if(worst){
    warn.dataset.level=worst.level;
    warn.textContent=(labels[worst.code]||'请检查')+' '+worst.ids.slice(0,4).join(' · ');
  }
  if(!result&&(!issues.length||error)){
    box.textContent=error||'运行前先核对孔位。运行后会检查短路、反接、过流和功率。';
  }else if(!issues.length){
    box.textContent=!powered?'电源已断开。电容可能还有电，电机也可能还在转。':'暂未发现异常。实物上电前，还要核对接线和额定值。';
  }else{
    box.innerHTML=issues.map(f=>`<div data-level="${f.level}"><strong>${labels[f.code]||'检查'} </strong>${f.message}
      <div>${f.ids.map(id=>`<button data-id="${id}" title="定位元件">${id}</button>`).join('')}</div></div>`).join('');
  }
}
function details(live=false){
  if(!live){
  const before=lastSample?.result;
  const saved=before?`上次 · ${lastSample.physics?clock(lastSample.physics.time)+' · ':''}端电压 ${volts(before.voltage)}　总电流 ${amps(before.current)}　功率 ${watts(before.voltage==null?0:before.voltage*before.current)}`:'';
  $('#dc-saved').textContent=saved+(before?'　同一元件的上次读数列在本次下方。':'');
  $('[data-do=forget]').hidden=!before;
  $('[data-do=sample]').disabled=!result;
  $('tbody').innerHTML=circuit.parts.map(p=>{
    const b=result?.branches[p.id];
    const old=lastSample?.circuit.parts.find(t=>t.id===p.id&&t.a===p.a&&t.b===p.b);
    const value=(key,fmt)=>{
      const show=r=>key==='v'&&r?.v===null?'悬空':fmt(r?.[key]);
      return `<td><span>${show(b)}</span>${old?`<small>${show(before.branches[p.id])}</small>`:''}</td>`;
    };
    return `<tr class="${p.id===selected?'dc-active':''}"><td><button data-id="${p.id}">${describe(p)}</button></td>
      <td>${p.a} → ${p.b}</td>${value('v',volts)}${value('i',amps)}${value('p',watts)}
      <td><span>${celsius(physics?.parts[p.id]?.temp)}</span>${old?`<small>${celsius(lastSample.physics?.parts[p.id]?.temp)}</small>`:''}</td>
      <td>${p.kind==='switch'?`<button data-switch="${p.id}">${p.closed?'断开':'合上'}</button>`:''}<button data-remove="${p.id}">拆下</button></td></tr>`;
  }).join('')||'<tr><td colspan="7">从工具栏选一件元件，或者从上方加载接线示例。</td></tr>';
  }else{
    const rows=$('tbody').rows;
    circuit.parts.forEach((p,i)=>{
      const b=result.branches[p.id],cells=rows[i].cells;
      const readings=[b.v==null?'悬空':volts(b.v),amps(b.i),watts(b.p),celsius(physics.parts[p.id]?.temp)];
      readings.forEach((v,j)=>{const span=cells[j+2].firstElementChild;if(span.textContent!==v)span.textContent=v});
    });
  }
  const balance=$('#dc-balance');
  if(!result)balance.textContent='点上方的「运行」求解。断电时保留接线，读数清空。';
  else{
    const supplied=result.current*(result.voltage??0);
    const consumed=Object.values(result.branches).reduce((s,b)=>s+(b.p||0),0);
    const residue=(x,u)=>x<1e-12?'< 1 p'+u:number(x*1e9,3)+' n'+u;
    balance.textContent=`电源端输出 ${watts(supplied)}　支路合计 ${watts(consumed)}　功率差 ${residue(Math.abs(supplied-consumed),'W')}　最大节点电流残差 ${residue(result.residual,'A')}`;
  }
}

let traceKey='',trace;
function plot(){
  const plot=$('#dc-sweep');
  plot.hidden=timed||!result;
  if(timed||!result)return;
  const key=JSON.stringify([circuit.parts,circuit.limit]);
  if(traceKey!==key){
    traceKey=key;trace=sweep(circuit);
    const ceiling=Math.max(0,...trace.map(r=>r?.invalid?0:r?.amps||0));
    const y=r=>ceiling?68-60*(r.amps/ceiling):68;
    const path=trace.map((r,i)=>{
      if(!r||r.invalid)return '';
      const line=trace[i-1]&&!trace[i-1].invalid?'L':'M';
      return line+(10+2*i)+' '+y(r).toFixed(2);
    }).join('');
    const danger=trace.map((r,i)=>r?.danger?`<path d="M${10+2*i} 74v4"/>`:'').join('');
    const cc=trace.findIndex(r=>r?.limited&&!r.invalid);
    const note=cc>=0?'首个限流点 '+cc/10+' V':'有效区间未限流';
    $('#dc-scale').textContent='峰值 '+amps(ceiling);
    $('#dc-trace').innerHTML=`<svg viewBox="0 0 260 82" role="img" aria-label="电源设定从 0 到 12 伏时的总电流曲线">
      <path d="M10 8H250M10 38H250M10 68H250M70 8V68M130 8V68M190 8V68" stroke="var(--rule)" fill="none"/>
      <path d="${path}" stroke="var(--accent)" stroke-width="2" fill="none"/>
      <g stroke="var(--warn)" stroke-width="2">${danger}</g>
      <path id="dc-cursor" stroke="var(--ink-soft)" stroke-dasharray="4 3" d="M0 4V70"/>
    </svg>`;
    $('#dc-cross').textContent=note+(danger?' · 红条标出风险':'')+
      (trace.some(r=>!r||r.invalid)?' · 无法可靠估算处留空':'');
  }
  $('#dc-cursor').setAttribute('transform','translate('+(10+20*circuit.volts)+' 0)');
  $('#dc-slide').value=circuit.volts;
  $('#dc-slide').setAttribute('aria-valuetext',circuit.volts+' V');
  $('#dc-now').textContent=circuit.volts+' V';
}
let sliding=false;
$('#dc-slide').oninput=e=>{
  if(!sliding){
    change(c=>c.volts=e.target.valueAsNumber,true);
    sliding=true;
  }else circuit.volts=e.target.valueAsNumber;
  render();
};
$('#dc-slide').onchange=()=>{sliding=false};


function render(recompute=true){
  layout();
  if(impossible()&&running)stop();
  if(timed)labTrace.configure(circuit.parts);
  if(running&&timed&&recompute)stepTime(0);
  if(running&&!timed){
    const r=solve(circuit);
    if(!r.ok){stop();physicsError=r.error}
    else result=r;
  }
  controls();paint(false);
}
function nextTip(){
  return lesson(circuit,result,powered,collisionsNow.find(c=>c.kind==='body'));
}
function showLesson(){
  const panel=$('#dc-lesson');
  panel.hidden=!guided;
  tip=guided?nextTip():null;
  const active=tip?.kind===tool&&!moving;
  const hints=active?tip.pair:['a2','f9'];
  for(const [i,k] of ['a','b'].entries())$('#dc-connect').elements[k].placeholder=hints[i];
  if(!tip)return;
  const {step,title,pair,text,action,id,lit}=tip;
  const words=[
    step+' / 7　'+title+(pair?'　'+pair.join(' → '):''),
    text+(pair?(active?' 按顺序点两个蓝圈，或在板下填孔号。':' 先选「'+title+'」。'):''),
    pair?(active?'填入孔号':'选'+title):({
      flip:'交换两脚',remove:'拆下 '+id,resistor:'换回 330 Ω',run:'运行',supply:'恢复设定',
      toggle:(lit?'断开 ':'合上 ')+id,disconnect:'接通输出'
    })[action]
  ];
  ['b','span','[data-do=assist]'].forEach((key,i)=>{
    const el=panel.querySelector(key);
    if(el.textContent!==words[i])el.textContent=words[i];
  });
  panel.querySelector('progress').value=result&&step===7&&action==='toggle'?7:step-1;
}
// Starting the lesson from this page should keep the old circuit in Undo.
for(const link of document.querySelectorAll('a[href$="lab.html?demo=guide"],a[href$="/lab?demo=guide"]')){
  link.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
    event.preventDefault();
    openGuide();
    $('#dc-lesson').scrollIntoView({block:'center'});
  });
}
function openGuide(){
  setCircuit(preset('empty'),'guide');
  pick('wire');
}
function assist(){
  const {kind,pair,id,action}=tip;
  if(pair){
    if(tool!==kind||moving)return pick(kind);
    const form=$('#dc-connect');
    form.elements.a.value=first=pair[0];form.elements.b.value=pair[1];
    render();note('请核对两只脚的孔号，再点「放置」。');
    $('button[type=submit]').focus();return;
  }
  if(action==='supply'){
    change(c=>{c.volts=5;c.limit=.05});resetTool();render();
  }else if(action==='remove')$('button[data-remove='+id+']').click();
  else if(action==='toggle')$('button[data-switch='+id+']').click();
  else if(action==='resistor')updatePart(id,{value:330});
  else if(action==='flip'){selected=id;actions.flip()}
  else actions[action]();
}
function paint(live){
  const state={...circuit,running,result,tool,first,selected,flow,physics,collisions:collisionsNow,paused,speed};
  if(!live)showLesson();
  if(tip?.pair&&tool===tip.kind&&!moving)state.targets=tip.pair;
  if(tool==='ohm'){
    state.parts=circuit.parts.filter(p=>!meters(p.kind));
    if(probe&&!probe.error&&probe.a!==probe.b){
      state.probe=probe;
      state.parts.push({id:'Ω1',kind:'ohm',a:probe.a,b:probe.b});
    }
  }
  $('#dc-space').hidden=view!=='3d';$('#dc-plane').hidden=view!=='flat';
  if(view==='3d')model.update(state);
  else drawFlat($('#dc-plane'),state,onHole,onPart,onHover);
  if(!live){
  $('#dc-demo').value=guided?'guide':currentDemo;
  $('#dc-volts').value=circuit.volts;$('#dc-limit').value=Math.round(circuit.limit*1000);
  }
  $('#dc-mode').textContent=result?(!powered?'输出断开':result.backfeed?'防倒灌':result.limited?'CC 限流':'CV 稳压'):'已断电';
  if(!live)$('#dc-run').textContent=impossible()?'先移开元件':running?timed?'■  结束':'■  断电':'▶  运行';
  $('#dc-run').setAttribute('aria-pressed',running);
  $('#dc-v').textContent=result?.voltage>=1?result.voltage.toFixed(3)+' V':volts(result?.voltage);
  $('#dc-i').textContent=amps(result?.current);
  root.dataset.mode=!running?'off':result.limited?'cc':'cv';
  if(!live){
  $('[data-do=undo]').disabled=!undo.length;$('[data-do=redo]').disabled=!redo.length;
  all('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',tool===b.dataset.tool));
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',view===b.dataset.view));
  all('[data-camera]').forEach(b=>b.disabled=view==='flat');
  $('[data-do=flow]').setAttribute('aria-pressed',flow);
  onHover('');help();inspect();plot();
  }else{
    if(watchedHole)onHover(watchedHole);
    const p=current(),b=p&&result.branches[p.id];
    if(b&&$('.dc-reading'))$('.dc-reading').textContent=(b.v==null?'悬空':volts(b.v))+' · '+amps(b.i)+' · '+watts(b.p);
    if(p&&$('#dc-physical'))$('#dc-physical').textContent=status(p);
  }
  $('#dc-time').textContent=clock(physics?.time||0);
  instrument(live);diagnosis(physicsError);details(live);liveBadge();labTrace.show(timed,paused);

}
function updatePart(id,props,keepPower=false){
  change(c=>Object.assign(c.parts.find(p=>p.id===id),props),keepPower);
  resetTool();selected=id;render();
}
function download(file,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(file);a.download=name;root.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function save(){
  const file=new Blob([JSON.stringify({format:'bichon-dc/1',mode:timed?'timed':'steady',...circuit},null,2)],{type:'application/json'});
  download(file,'bichon-circuit.json');
  note('已导出接线和参数。导入时从常温、无储能的初始状态开始。');
}
const upload=$('input[type=file]');
upload.onchange=async()=>{
  const file=upload.files[0];upload.value='';
  if(!file)return;
  try{
    if(file.size>65536)throw Error('接线文件不能超过 64 KB。');
    const data=JSON.parse(await file.text());
    if(data?.format!=='bichon-dc/1')throw Error('请选择从实验台导出的接线 JSON。');
    setCircuit(validate(data),'custom',data.mode);note('已导入接线，电源处于断开状态。');
  }catch(e){note(e instanceof SyntaxError?'无法读取 JSON。原来的接线已保留。':e.message)}
};
function focus(on){
  root.classList.toggle('dc-full',on);
  $('[data-do=focus]').textContent=on?'退出铺满':'铺满窗口';
  if(!on)root.scrollIntoView({block:'nearest'});
}
const actions={
  assist,leave:()=>{guided=false;currentDemo='custom';resetTool();render()},
  undo:()=>history(undo,redo),redo:()=>history(redo,undo),
  run:()=>{
    if(running){stop();resetTool();render();return}
    const id=selected;resetTool();selected=id;physicsError='';running=true;render();
  },
  pause:()=>{paused=!paused;render(false)},
  disconnect:()=>{powered=!powered;render()},
  reset:()=>{stop();resetTool();render();note('已换上完好的元件，温度回到 25 °C，电容和电机储能已清零。')},
  stall:()=>updatePart(selected,{stalled:!current().stalled},true),
  csv:()=>download(new Blob(['\uFEFF',labTrace.csv()],{type:'text/csv;charset=utf-8'}),'bichon-'+labTrace.channel()+'.csv'),
  move:()=>pick(current().kind,selected),
  flip:()=>{const p=current();updatePart(p.id,{a:p.b,b:p.a})},
  clear:()=>setCircuit({...circuit,parts:[]},'empty'),
  save,load:()=>upload.click(),cancel:()=>pick('select'),
  sample:()=>{if(result){lastSample={circuit:clone(circuit),result,physics};details()}},
  forget:()=>{lastSample=null;details()},
  flow:()=>{flow=!flow;render()},
  focus:()=>focus(!root.classList.contains('dc-full')),
};
root.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||button.disabled)return;
  const d=button.dataset;
  if(d.step)playStep(Number(d.step));
  if(d.do)actions[d.do]();
  if(d.tool)pick(d.tool);
  if(d.view){view=d.view;render()}
  if(d.camera)model.camera(d.camera);
  if(d.id){resetTool();selected=d.id;render()}
  if(d.remove){
    change(c=>c.parts=c.parts.filter(p=>p.id!==d.remove));
    resetTool();render();note('已断电并拆下 '+d.remove+'。可以撤销。');
  }
  if(d.switch){
    const p=circuit.parts.find(t=>t.id===d.switch);
    updatePart(p.id,{closed:!p.closed},true);
  }
  if(d.color!==undefined)updatePart(selected,{color:colors[d.color]});
  if(d.ohms)updatePart(selected,{value:Number(d.ohms)});
});
root.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='dc-watch'){liveBadge();return}
  if(el.id==='dc-analysis'){
    stop();resetTool();timed=needsTime()||el.value==='timed';speed=1;render();return;
  }
  if(el.id==='dc-speed'){speed=Number(el.value);return}
  if(el.id==='dc-rating'){updatePart(selected,{rating:Number(el.value)});return}
  if(['dc-cap','dc-load'].includes(el.id)){
    if(!el.value||!el.checkValidity()){render();note(el.id==='dc-load'?'负载填 0 到 100 的整数。':'电容量填 1 到 10000 之间的整数，单位是 µF。');return}
    if(el.id==='dc-cap')updatePart(selected,{value:Number(el.value)});
    else updatePart(selected,{load:Number(el.value)},true);
    return;
  }
  if(el.id==='dc-demo'){
    if(el.value==='guide')openGuide();
    else setCircuit(preset(el.value),el.value);
    return;
  }
  if(el.id==='dc-w'){updatePart(selected,{watts:Number(el.value)});return}
  if(!['dc-r','dc-volts','dc-limit'].includes(el.id))return;
  if(!el.value||!el.checkValidity()){
    render();note('请输入范围内的数字。电压 0–12 V，限流 1–1000 mA，电阻 1–10000000 Ω。');return;
  }
  const n=el.id==='dc-volts'?Math.round(el.valueAsNumber*10)/10:Math.round(el.valueAsNumber);
  if(el.id==='dc-r')updatePart(selected,{value:n});
  else{
    change(c=>{if(el.id==='dc-volts')c.volts=n;else c.limit=n/1000},true);
    render();
  }
});
$('#dc-connect').onsubmit=e=>{
  e.preventDefault();
  if(tool==='select')return;
  const f=e.currentTarget.elements;
  connect(f.a.value.trim().toLowerCase(),f.b.value.trim().toLowerCase());
};
$('#dc-connect input[name=a]').oninput=e=>{
  const h=e.target.value.trim().toLowerCase();first=validHole(h)?h:'';render();
};
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){
    if(tool!=='select'||first)pick('select');
    else if(root.classList.contains('dc-full'))focus(false);
  }
  if(!root.contains(e.target)||e.target.closest('input,textarea,select,[contenteditable]'))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault();e.shiftKey?actions.redo():actions.undo();
  }
});
if(guided){model?.camera('plan');tool='wire'}
render();
