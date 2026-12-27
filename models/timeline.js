// Only keep a bounded history of sampled readings. The solver state lives
// separately, so inspecting an earlier sample never changes the circuit.
export const timeBar=`<div id="dc-timebar" hidden>
  <output id="dc-time">0 s</output>
  <button data-do="pause">暂停</button>
  <select id="dc-speed" aria-label="模拟速度">
    <option value="0.01">慢放 0.01×</option><option value="0.1">慢放 0.1×</option>
    <option value="1" selected>标准 1×</option><option value="4">加速 4×</option>
  </select>
  <div class="dc-steps" aria-label="单步推进"><button data-step=".0001">+0.1 ms</button><button data-step=".01">+10 ms</button><button data-step="1">+1 s</button></div>
  <button data-do="disconnect">切断输出</button>
  <button data-do="reset">重置实验</button>
  <small>故障仅限模拟 · 参数为教学假设</small>
</div>`;

export const scope=`<div id="dc-scope" class="dc-box" hidden>
  <div class="dc-head">时间曲线<select id="dc-watch" aria-label="观察哪个元件"></select></div>
  <div class="dc-metric"><select id="dc-variable" aria-label="上方曲线测量项"></select><b id="dc-y1"></b></div>
  <div id="dc-top"></div>
  <div class="dc-metric">支路电流<b id="dc-y2"></b></div><div id="dc-bottom"></div>
  <div class="dc-axis"><span id="dc-start"></span><span id="dc-end"></span></div>
  <input type="range" id="dc-scrub" min="0" max="1" step="1" aria-label="查阅历史样本" hidden>
  <div class="dc-axis"><small id="dc-cursor-time"></small><button data-do="csv">导出 CSV</button></div>
</div>`;
export const clock=t=>t===0?'0 s':t<1?Number((t*1000).toFixed(2))+' ms':Number(t.toFixed(4))+' s';
export const celsius=t=>Number.isFinite(t)?t.toFixed(1)+' °C':'—';
const signals={
  temp:['温度','°C',celsius],
  voltage:['内部电压','V'],rpm:['转速','rpm',v=>Math.round(v)+' rpm'],
  v:['两端电压','V'],heat:['发热功率','W'],p:['端口功率','W'],i:['支路电流','A'],
  energy:['储能','J'],backEmf:['反电动势','V'],current:['绕组电流','A']
};
function channels(p){
  const common=['v','p'];
  if(p?.kind==='capacitor')return ['voltage','energy',...common];
  if(p?.kind==='motor')return ['rpm','current','backEmf','temp','heat','energy',...common];
  if(['led','green','diode','zener','resistor'].includes(p?.kind))return ['temp','heat',...common];
  return common;
}
function series(data,key,index,format){
  let low=0,high=0;
  for(const row of data){
    const y=row[key];
    if(!Number.isFinite(y))continue;
    low=Math.min(low,y);high=Math.max(high,y);
  }
  if(low===high)high=1;
  const span=high-low;
  const first=data[0].t,interval=data.at(-1).t-first||1;
  const x=t=>65+188*(t-first)/interval,y=v=>4+43*(high-v)/span;
  let d='',cmd='M';
  for(const row of data){
    if(!Number.isFinite(row[key])){cmd='M';continue}
    d+=cmd+x(row.t).toFixed(2)+' '+y(row[key]).toFixed(2);
    cmd='L';
  }
  const dot=data[index],cx=x(dot.t),cy=y(dot[key]);
  return `<svg viewBox="0 0 256 52" role="img" aria-label="${signals[key][0]}，下限 ${format(key,low)}，上限 ${format(key,high)}">
    <path d="M65 4H253 M65 25.5H253 M65 47H253 M65 4V47 M128 4V47 M190 4V47" fill="none" stroke="var(--rule)"/>
    <g fill="var(--muted)" font-size="10.5" text-anchor="end"><text x="60" y="11">${format(key,high)}</text><text x="60" y="48">${format(key,low)}</text></g>
    <path d="M65 ${y(0)}H253" stroke="var(--rule-strong)"/>
    <path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8"/>
    ${Number.isFinite(dot[key])?`<path d="M${cx} 0v52" stroke="currentColor" stroke-dasharray="3 2"/><circle cx="${cx}" cy="${cy}" r="3" fill="currentColor"/>`:''}
  </svg>`;
}

export function timeline($,unit){
  const watch=$('#dc-watch'),variable=$('#dc-variable'),slider=$('#dc-scrub');
  const format=(k,v)=>!Number.isFinite(v)?'—':signals[k][2]?.(v)??unit(v,signals[k][1]);
  let rows=[],parts=[],id='',picking=false;
  const current=()=>parts.find(p=>p.id===id);
  const draw=()=>{
    const data=rows.map(r=>r.values[id]);
    const n=data.length;
    if(!picking)slider.value=Math.max(n-1,0);
    const j=Math.min(n-1,+slider.value);
    const key=variable.value;
    for(const [k,i,div] of [[key,1,'top'],['i',2,'bottom']]){
      const title=$('#dc-y'+i),plot=$('#dc-'+div);
      title.textContent=n?format(k,data[j][k]):'—';
      plot.innerHTML=n?series(data,k,j,format):'';
    }
    $('#dc-start').textContent=n?clock(data[0].t):'';
    $('#dc-end').textContent=n?clock(data[n-1].t):'';
    $('#dc-cursor-time').textContent=!n?'运行后开始采样':picking?'样本 '+clock(data[j].t):slider.hidden?'暂停可查看读数':'拖动查看读数';
    slider.setAttribute('aria-valuetext',n?clock(data[j].t):'');
    $('[data-do=csv]').disabled=!n;
  };
  const variables=()=>{
    variable.innerHTML=channels(current()).map(k=>`<option value="${k}">${signals[k][0]}</option>`).join('');
  };
  watch.onchange=()=>{id=watch.value;variables();draw()};
  variable.onchange=draw;
  slider.oninput=()=>{picking=true;draw()};
  return {
    clear(){rows=[];picking=false;parts=[];id=''},
    channel:()=>id,
    configure(list){
      if(list.map(p=>p.id).join()===parts.map(p=>p.id).join())return;
      parts=list;
      watch.innerHTML=list.map(p=>`<option value="${p.id}">${p.id}</option>`).join('');
      id=['motor','capacitor','resistor','led','green','zener','diode'].map(k=>list.find(p=>p.kind===k)).find(Boolean)?.id||list[0]?.id||'';
      watch.value=id;variables();
    },
    record(state,result){
      if(!parts.length)return;
      const values={};
      for(const p of parts){
        const phys=state.parts[p.id];
        values[p.id]={t:state.time,...result.branches[p.id],...phys};
      }
      rows.push({values});
      if(rows.length>420)rows.shift();
      picking=false;
    },
    show(visible,paused){
      $('#dc-scope').hidden=!visible||!parts.length;
      if(!visible||!parts.length)return;
      slider.hidden=!paused||rows.length<2;
      slider.max=Math.max(0,rows.length-1);
      if(!paused)picking=false;
      draw();
    },
    csv(){
      const keys=[...channels(current()),'i'];
      return [`time_s,${keys.map(k=>id+'_'+k+'_'+signals[k][1]).join(',')},failed`,
        ...rows.map(({values})=>{
          const v=values[id];
          return [v.t,...keys.map(k=>v[k]??''),Number(!!v.burned)].join(',');
        })].join('\r\n');
    }
  };
}
