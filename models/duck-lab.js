import {notebook} from './duck-notes.js';
import {createDuck} from './duck.js';
import joints from '../projects/microduck/joints.json';
import {paths,links,trace,worksheet} from './duck-map.mjs';

const lab=document.getElementById('duck-lab');
const $=s=>lab.querySelector(s);
const rows=Object.entries(paths).map(([name,ids])=>`<div class="dk-row">
  <strong>${name}</strong>${ids.map(id=>typeof id==='number'?`<button data-joint="${id}" aria-label="${id} 号，${joints.find(j=>j.id===id).label}">${id}</button>`:`<small>${id}</small>`).join('')}</div>`);
const views={home:'复位',front:'正面',back:'背面',left:'左侧',right:'右侧',out:'−',in:'＋'};
lab.innerHTML=`<div class="sim-head"><small>LAB 13</small><h3>认关节，找断线</h3></div>
  <div class="dk-views">${Object.entries(views).map(([k,v])=>`<button data-dk-view="${k}" aria-label="${k==='out'?'缩小':k==='in'?'放大':v}">${v}</button>`).join('')}</div>
  <div class="dk-model"></div>
  <div class="dk-card" role="status" aria-atomic="true"></div>
  <small class="helper dk-note"></small>
  <div class="dk-paths">${rows.join('')}</div>
  <div class="dk-toolbar"><button data-next>沿线找下一颗 →</button><button data-save>下载空白名册 CSV</button></div>
  <div class="dk-fault">
    <h3>如果一根线中间断了呢？</h3>
    <span>只在这里试。选一段线，猜猜主控还能收到几颗舵机的回复。</span>
    <div class="dk-inputs">
      <label>哪一段<select id="dk-gap"><option value="-1">全部连好</option>${links.map(([a,b],i)=>`<option value="${i}">${a} — ${b}</option>`).join('')}</select></label>
      <label>断开哪一根<select id="dk-type"><option value="data">信号线 DATA</option><option value="supply">正电源线</option></select></label>
      <button data-reset>全部接回</button>
    </div>
    <div class="dk-answer" aria-live="polite"></div>
    <small class="helper">只看理想通断。按图中单路供电、无反向供电、无旁路计算，省略 IMU。没有模拟接触不良、压降、噪声或协议错误。不会连接实物。</small>
  </div>`;
let current=23,duck=null;
function select(id){
  current=id;duck?.select(id);draw();
}
function draw(){
  const cut=Number($('#dk-gap').value),kind=$('#dk-type').value;
  const {host,online,powered,seen,missing}=trace(cut,kind);
  duck?.markMissing(missing);
  lab.querySelectorAll('[data-joint]').forEach(b=>{
    const id=Number(b.dataset.joint);
    b.setAttribute('aria-pressed',current===id);
    b.classList.toggle('lost',!online(id));
  });
  const item=joints.find(j=>j.id===current);
  const path=Object.values(paths).find(p=>p.includes(current));
  const tail=path[path.indexOf(current)+1];
  $('[data-next]').textContent=Number.isInteger(tail)?'沿线看 '+tail+' 号 →':'从这组第一颗看起 ↺';
  const status=!powered(current)?'没供电':!host?'有电，主控掉电':online(current)?'能应答':'有电，收不到请求';
  $('.dk-card').innerHTML=`<div><b>${current} · ${item.label}</b> <code>${item.name}</code><strong>${status}</strong></div>${item.hint}`;
  let answer='从 HUB 看三条线。头部这条线一直接到 HAT，主控从那一头发问。点任意编号，可以在图里找它。';
  if(cut>=0){
    const [a,b]=links[cut];
    const gap=a+' 和 '+b+' 之间';
    if(!host)answer=gap+'的正电源线断了。HAT 拿不到电，主控也就没法发问。别把「没有扫描结果」当成「扫到了零颗」。';
    else if(kind==='supply')answer=gap+'断了供电。缺席的是 '+missing.join('、')+' 号。信号线仍然连着，没电的关节却答不了话。';
    else if(paths['头颈'].includes(b))answer='从 HAT 这一端反过来数。'+(seen.length?'还能听到 '+seen.join('、')+' 号。':'第一段就不通。')+'请求过不了 '+b+' 和 '+a+' 之间的断点，传不到 HUB。电源线仍然是通的。';
    else answer=gap+'的信号线断了。'+missing.join('、')+' 号仍有电，却收不到请求。换成正电源线再看，扫描结果能分清这两种故障吗？';
  }
  const label=host?`模拟应答　${seen.length} / 15`:'主控掉电，无法扫描';
  $('.dk-answer').innerHTML=`<b>${label}</b>
    <div class="dk-strip" aria-hidden="true">${joints.map(({id})=>`<span class="${online(id)?'':'lost'}">${id}</span>`).join('')}</div>${answer}`;
  $('[data-reset]').disabled=cut<0;
}
try{duck=createDuck($('.dk-model'),select)}catch(err){console.warn('改用关节接线表',err)}
$('.dk-note').textContent=duck?'拖动旋转，点编号找关节。左右以鸭子为准。金色虚线只标轴线，不表示正方向。尺寸、姿态和外壳均为示意。':'当前设备未开启三维显示。下方三排按接线顺序排列，点编号同样可以查位置、模拟断线。';
if(!duck){$('.dk-model').hidden=true;$('.dk-views').hidden=true}
lab.addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset;
  if(!d)return;
  if(d.joint)select(Number(d.joint));
  if(d.dkView)duck?.view(d.dkView);
  if(d.next!==undefined){
    const path=Object.values(paths).find(p=>p.includes(current));
    const next=path[path.indexOf(current)+1];
    select(Number.isInteger(next)?next:path[1]);
  }
  if(d.reset!==undefined){$('#dk-gap').value='-1';$('#dk-type').value='data';draw()}
  if(d.save!==undefined)download('bench.csv','text/csv',worksheet(joints));
});
$('#dk-gap').onchange=()=>{
  const pair=links[Number($('#dk-gap').value)];
  if(!pair)draw();
  else select(pair[1]==='HAT'?pair[0]:pair[1]);
};
$('#dk-type').onchange=draw;
select(current);

function download(name,type,content){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
  a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
notebook(document.getElementById('duck-log'),download);
