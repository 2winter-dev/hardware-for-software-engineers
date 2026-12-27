import {resistorBands} from './bench-parts.js';
import {net} from './dc.mjs';
import {rows,tools,meters} from './kit.mjs';

// A keyboard-accessible HTML form next to this SVG uses the same hole names.
const xy=h=>[48+(Number(h.slice(1))-1)*36, [42,100,130,160,190,220,290,320,350,380,410,468][rows.indexOf(h[0])]];
const glyphs={
  select:'<path d="M9 4l21 12-10 1 5 9-5 2-5-10-7 6z" fill="#edf4fb" stroke="#345683" stroke-width="2"/>',
  wire:'<path d="M3 25v-3m34 3v-3" stroke="#929fac" stroke-width="3"/><path d="M3 22C3 2 37 2 37 22" stroke="#287bdd" stroke-width="5" fill="none"/>',
  capacitor:'<path d="M14 20v10m12-10v10" stroke="#657988" stroke-width="2"/><rect x="9" y="7" width="22" height="17" rx="3" fill="#247497"/><ellipse cx="20" cy="7" rx="11" ry="4" fill="#c4deea" stroke="#377197"/><path d="M13 13v8" stroke="#79b6ca" stroke-width="2"/>',
  motor:'<circle cx="20" cy="16" r="12" fill="#afbbc0" stroke="#526572"/><path d="M19 16C-4 28 1 5 20 14C18-6 38 3 22 16C41 29 19 35 19 16" fill="#d87b24"/><circle cx="20" cy="16" r="4" fill="#183757"/>',
  switch:'<rect x="5" y="8" width="30" height="16" rx="3" fill="#929ea6"/><rect x="8" y="11" width="24" height="10" rx="2" fill="#172634"/><rect x="9" y="12" width="12" height="8" rx="1" fill="#607684"/>',
  diode:'<rect x="8" y="9" width="24" height="14" rx="3" fill="#263547"/><path d="M26 9v14" stroke="#d1dbe5" stroke-width="4"/>',
  zener:'<rect x="8" y="9" width="24" height="14" rx="3" fill="#e39854"/><path d="M26 9v14" stroke="#343340" stroke-width="4"/>',
};
function lamp(green){
  return `<path d="M16 22v8m8-8v6" stroke="#8295a9" stroke-width="2"/>
    <path d="M11 21V12a9 9 0 0 1 18 0v9h2v3H9v-3Z" fill="${green?'#13a46c':'#ee4d43'}"/>
    <path d="M15 13q0-5 4-5" stroke="#fff" opacity=".74" stroke-linecap="round" stroke-width="3" fill="none"/>`;
}
function resistor(value){
  const bands=resistorBands(value);
  const rings=bands.map((color,i)=>{
    const x=i===bands.length-1?29:10+i*(bands.length===4?5:4);
    return `<path d="M${x} 10v12" stroke="#${color.toString(16).padStart(6,'0')}" stroke-width="2.6"/>`;
  });
  return `<rect x="6" y="9" width="28" height="14" rx="5" fill="#ecd7ab" stroke="#b18d65"/>${rings.join('')}`;
}
function body(k,value=330){
  const logo=glyphs[k] || (meters(k)||k==='ohm'?`<circle cx="20" cy="16" r="13" fill="#ffd255" stroke="#956524"/><text x="20" y="21" font-size="16" font-weight="700" text-anchor="middle" fill="#273547">${k==='ohm'?'Ω':tools[k][1]}</text>`:lamp(k==='green'));
  const leads=['resistor','switch','diode','zener'].includes(k)?'<path d="M0 16H40" stroke="#98a7b3" stroke-width="2.8"/>':'';
  return leads+(k==='resistor'?resistor(value):logo);
}
export function glyph(k){
  return `<svg viewBox="0 0 40 32" aria-hidden="true">${body(k)}</svg>`;
}

export function drawFlat(root,state,onHole,onPart,onHover){
  const {selected,first,result,tool}=state;
  const inspect=state.parts.find(p=>p.id===selected);
  const lit=new Set((first?[first]:inspect?[inspect.a,inspect.b]:[]).map(net));
  const holes=[];
  let labels='';
  for(const r of rows){
    const y=xy(r+'1')[1];
    const color=r==='p'?'#ca4135':r==='n'?'#1b539a':'#556376';
    labels+=`<text x="16" y="${y+5}" fill="${color}">${r.toUpperCase()}</text>`;
    for(let c=1;c<=17;c++){
      const id=r+c,[x]=xy(id);
      if(r==='a')labels+=`<text x="${x}" y="78" fill="#495b72">${c}</text>`;
      const active=lit.has(net(id));
      holes.push(`<g data-hole="${id}"><circle cx="${x}" cy="${y}" r="${active?11:7}" fill="${id===first?'#ffc23d':active?'#25a497':'#415469'}"/><circle cx="${x}" cy="${y}" r="15" fill="transparent"/></g>`);
    }
  }
  const parts=state.parts.map(p=>{
    const [x,y]=xy(p.a),[u,v]=xy(p.b);
    const probe=meters(p.kind)||p.kind==='ohm';
    const offset=probe?(x+u>1150?-28:28):0, midX=(x+u)/2+offset,midY=(y+v)/2;
    const issue=result?.issues?.find(f=>f.ids.includes(p.id));
    const reading=result?.branches?.[p.id];
    const bodyState=state.physics?.parts[p.id];
    const interference=state.collisions?.some(c=>c.ids.includes(p.id));
    const col=bodyState?.burned?'#34291e':issue?.level==='danger'?'#ef4b2f':p.color||'#445b73';
    const line=`M${x} ${y} L${midX} ${midY} L${u} ${v}`;
    const flow=state.flow && reading && Math.abs(reading.i)>=1e-7 && !['voltmeter','capacitor'].includes(p.kind);
    const on=(p.kind==='led'||p.kind==='green')&&reading?.i>1e-5;
    const axis=['resistor','switch','diode','zener'].includes(p.kind);
    const angle=axis?Math.atan2(v-y,u-x)*180/Math.PI:0;
    const ring=bodyState?.burned?'#462913':interference?'#dd7e15':bodyState?.temp>80?'#e84623':issue?.level==='danger'?'#cf3617':issue?.code==='breakdown'?'#1470b4':'';
    const img=p.kind==='wire'?'':`<g transform="translate(${midX} ${midY}) rotate(${angle}) translate(-18 -14)"><svg width="36" height="28" x="0" y="0" viewBox="0 0 40 32">${body(p.kind,p.value)}</svg></g>`;
    const status=bodyState?.burned?'烧毁':p.kind==='motor'&&bodyState?Math.round(bodyState.rpm)+' rpm':p.kind==='switch'?(p.closed?'合':'断'):'';
    return `<g data-part="${p.id}"><path d="${line}" stroke="${p.id===selected?'#ffbd36':'white'}" stroke-width="${p.id===selected?15:10}" fill="none"/>
      <path d="${line}" stroke="${col}" stroke-width="7" stroke-linecap="round" fill="none"/>
      ${flow?`<path d="${line}" stroke="#fff7ac" stroke-width="3" fill="none" stroke-dasharray="5 16" class="dc-pulse" style="animation-direction:${reading.i>0?'normal':'reverse'}"/>`:''}
      ${ring?`<circle cx="${midX}" cy="${midY}" r="22" stroke="${ring}" stroke-width="3" fill="none" class="dc-ring"/>`:''}
      ${on?`<circle cx="${midX}" cy="${midY}" fill="${p.kind==='led'?'#f43e15':'#21cc56'}" opacity=".45" r="24"/>`:''}${img}
      <circle cx="${x}" cy="${y}" fill="${probe?'#df3322':col}" r="6"/><circle cx="${u}" cy="${v}" fill="${probe?'#1b212a':col}" r="6"/>
      <text x="${midX}" y="${midY-(img?20:8)}" fill="#182f46" stroke="#fff" stroke-width="4" paint-order="stroke">${p.id} ${status}</text></g>`;
  }).join('');
  const hints=state.targets?.map((id,i)=>{
    const [x,y]=xy(id);
    return `<g pointer-events="none"><circle cx="${x}" cy="${y}" r="15" fill="#004fa3" stroke="white" stroke-width="2"/><text x="${x}" y="${y+6}" fill="white">${first===id?'✓':i+1}</text></g>`;
  }).join('')||'';
  root.innerHTML=`<svg class="dc-flat" viewBox="-1 0 660 510" role="group" aria-label="平面接线板">
    <rect x="0" y="6" width="658" height="498" rx="12" fill="#faf9f4"/>
    <rect x="0" y="239" width="658" height="32" fill="#d0d5da"/>
    <path d="M24 22H648" stroke="#ca4135" stroke-width="4"/><path d="M24 490H648" stroke="#1b539a" stroke-width="4"/>
    <g text-anchor="middle" font-size="16" font-weight="600">${labels}${holes.join('')}
    <g pointer-events="${tool==='select'?'auto':'none'}">${parts}</g>${hints}</g></svg>`;
  root.onclick=e=>{
    const el=e.target.closest('[data-hole],[data-part]');
    if(el)el.dataset.hole?onHole(el.dataset.hole):onPart(el.dataset.part);
  };
  root.onpointermove=e=>onHover(e.target.closest('[data-hole]')?.dataset.hole||'');
  root.onpointerleave=()=>onHover('');
}
