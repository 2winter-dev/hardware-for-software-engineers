import {net} from './dc.mjs';
import {preset,tools,rows} from './kit.mjs';

// Check connectivity, not click order. A different hole on the same spring
// clip is equally good. Keep each future contact free when suggesting holes.
const lamp=preset('lamp');
const why=[
  'p 是红色正电源轨，a2 是上半板第 2 列的第一个孔。先把电源正端引到这一列。',
  '第 2 列的 a2 到 e2 共用一片金属夹。用 330 Ω 电阻把这列接到第 8 列，给红灯限流。',
  '上半板的第 8 列连着电阻。长脚先接这里，短脚跨过中间的沟，落在下半板。',
  '灯的短脚已经在下半板第 8 列了。把开关接到这一列和第 14 列，等会儿用它关灯。',
  '从下半板第 14 列回到蓝色负电源轨。接好这根线，电流就有路回到电源了。',
  '红笔接灯的长脚那一侧，黑笔接短脚那一侧。表笔和灯脚各占一个孔，靠金属夹相连。'
];
const same=(a,b)=>net(a)===net(b);
function spare(target,parts){
  if(!parts.some(p=>p.a===target||p.b===target))return target;
  const reserved=lamp.parts.flatMap(p=>[p.a,p.b]);
  const choices=Array.from(rows).flatMap(r=>Array.from({length:17},(_,i)=>r+(i+1)))
    .filter(h=>same(h,target)&&!parts.some(p=>p.a===h||p.b===h));
  return choices.find(h=>!reserved.includes(h))||choices[0];
}

export function lesson(circuit, result, powered, clash){
  const {parts}=circuit;
  const extra=new Set(parts), matched=[];
  let next=-1;
  for(const [index,target] of lamp.parts.entries()){
    const p=[...extra].find(p=>p.kind===target.kind&&(
      same(p.a,target.a)&&same(p.b,target.b) ||
      same(p.a,target.b)&&same(p.b,target.a)));
    if(p){
      matched[index]=p;extra.delete(p);
    }else if(next<0)next=index;
  }
  const step=next<0?7:next+1;
  const fix=(part,text,action='remove')=>({step,text,id:part.id,action,title:'停一下，看看 '+part.id});
  if(extra.size){
    const p=extra.values().next().value;
    const text=same(p.a,p.b)?p.a+' 和 '+p.b+' 在同一片金属夹上。两脚之间没有电压差。':
      p.kind==='ammeter'?'要量灯两端相差多少伏，请换电压档。电流档只能串进支路。':
      next<0?'这次练习只用六件。要保留自己的接法，可以退出引导。':
      '这一步需要用'+tools[lamp.parts[next].kind][0]+'连接 '+lamp.parts[next].a+' 和 '+lamp.parts[next].b+' 所在的两组孔。'+p.id+' 的接法与练习不符。';
    return fix(p,text);
  }
  for(const i of [2,5]){
    const p=matched[i];
    if(p&&!same(p.a,lamp.parts[i].a))return fix(p,i===2?'灯的方向反了。阳极要朝电阻，阴极朝开关。':'红黑表笔接反了，这样读到的电压符号会相反。','flip');
  }
  const [,r,d,s,,v]=matched;
  if(r&&r.value!==330)return fix(r,'先用 330 Ω，做完再换一个阻值看看亮度怎么变。','resistor');
  if(clash)return fix(parts.find(p=>p.id===clash.ids[0]),'两件元件的外壳挤在了一起。拆下一件，在同组孔里挪个位置再试。');
  if(next>=0){
    const target=lamp.parts[next];
    return {step,kind:target.kind,title:tools[target.kind][0],text:why[next],
      pair:[spare(target.a,parts),spare(target.b,parts)]};
  }
  if(circuit.volts!==lamp.volts||circuit.limit!==lamp.limit)
    return {step,title:'核对电源',text:'为了和书里的数对得上，先设为 5 V、限流 50 mA。限流指允许的上限，实际电流还得看你接了什么。',action:'supply'};
  if(!result)return {step,title:'接好了，试着读一次表',text:'点「运行」。先猜一猜，电源是 5 V，红灯两端也会有 5 V 吗？',action:'run'};
  if(!powered)return {step,title:'输出已切断',text:'接通电源输出，再用板上的开关来控制灯。',action:'disconnect'};
  if(!s.closed)return {step,title:'开关断开，灯灭了',text:'电源两端仍有电压，可是电流回不去了。再合上 '+s.id+'，看电流会不会又出现。',id:s.id,action:'toggle'};
  const branch=result.branches;
  return {step,title:'灯亮了！',text:v.id+' 量到红灯两端相差 '+branch[v.id].v.toFixed(2)+' V，电阻分去 '+Math.abs(branch[r.id].v).toFixed(2)+' V。流过红灯的电流约为 '+(branch[d.id].i*1000).toFixed(3)+' mA。断开 '+s.id+'，再看总电流。',id:s.id,action:'toggle',lit:true};
}
