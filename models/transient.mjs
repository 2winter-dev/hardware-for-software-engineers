// Educational lumped models, SI units. Rθ [K/W], τ [s], threshold [°C].
// These values are assumptions, NOT manufacturer failure specifications.
import {solveNetwork, MOTOR, damping, ESR} from './dc.mjs';
const ambient=25;
const thermal={
  led:[1000,.7,125],green:[1000,.7,125],diode:[150,2,160],zener:[150,2,160],motor:[50,9,130]
};
function model(p) {
  return p.kind==='resistor' ? [75/(p.watts??.25),6,180] : thermal[p.kind];
}
function fresh(p) {
  const s={kind:p.kind,temp:model(p)?ambient:null,burned:false,burnedAt:null,current:0,heat:0,energy:0};
  if (p.kind==='motor') Object.assign(s,{rpm:0,omega:0,angle:0,backEmf:0,torque:0,clampPeak:0,lastFlyback:null});
  if (p.kind==='capacitor') s.voltage=0;
  return s;
}

// Backward Euler is dissipative. Limit absolute changes in state as well
// as wall-clock steps so the first few µs are sampled even at slow UI rates.
const projection=1e-8;
function update(parts,old,result,h,time){
  const next=Object.create(null);
  let change=0,until=h,failed=false;
  for (const p of parts) {
    const s=old[p.id], branch=result.branches[p.id];
    const q=next[p.id]={...s,current:branch.i,heat:Math.max(0,branch.p)};
    if (p.kind==='capacitor') {
      const c=p.value*1e-6;
      q.voltage=s.voltage+h*q.current/c;
      q.energy=.5*c*q.voltage**2;
      q.heat=ESR*q.current**2;
      change=Math.max(change,Math.abs(q.voltage-s.voltage)/.012);
    }
    if (p.kind==='motor') {
      const {R,L,K,J}=MOTOR;
      // A zero-duration refresh must not repeatedly advance inductive
      // history (for example, dragging a slider while paused).
      const i=s.burned ? 0 : h ? branch.winding : s.current;
      q.current=i;
      q.torque=K*i;
      q.omega=p.stalled ? 0 : (J*s.omega+h*q.torque)/(J+h*damping(p));
      q.rpm=q.omega*30/Math.PI;
      q.angle=s.angle+h*(p.stalled?0:(q.omega+s.omega)/2);
      q.backEmf=K*q.omega;
      q.energy=.5*(L*i*i+J*q.omega**2);
      q.heat=R*i*i;
      if (branch.clamped) {
        q.lastFlyback=time+h;
        q.clampPeak=Math.max(q.clampPeak,Math.abs(branch.v));
      }
      if (!s.burned) change=Math.max(change,Math.abs(i-s.current)/.004);
      if (!p.stalled) change=Math.max(change,Math.abs(q.omega-s.omega)/2);
    }
    q.peakCurrent=Math.max(s.peakCurrent??0,Math.abs(q.current));
    const t=model(p);
    if (!t) continue;
    const [theta,tau,cut]=t;
    const target=ambient+theta*q.heat;
    q.temp=s.temp+(target-s.temp)*(-Math.expm1(-h/tau));
    if (!s.burned && q.temp>=cut) {
      // Split precisely at the first crossing under the step's constant
      // heat assumption. The remainder must see the branch open.
      const hit=tau*Math.log1p((cut-s.temp)/(target-cut));
      until=Math.min(until,Math.max(projection,hit));
      q.temp=cut;q.burned=true;q.burnedAt=time+h;
      failed=true;
    }
  }
  return {next,change,until,failed};
}

function diagnostics(circuit,state,r) {
  const add=(level,code,id,message)=>r.issues.push({level,code,ids:id?[id]:[],message});
  // A source-side open need not mean that all other currents stopped.
  for(const issue of r.issues){
    if(issue.code!=='open')continue;
    const failed=circuit.parts.filter(p=>state.parts[p.id].burned);
    if(failed.length){
      issue.ids=failed.map(p=>p.id);
      issue.message='电源到负载的回路已断开。检查失效的元件和开关位置。';
    }else if(circuit.parts.some(p=>state.parts[p.id].energy>1e-10)){
      issue.message='电源回路已断开。电容或电机仍有储能，看看支路电流和电压怎么变。';
    }
  }
  if (r.backfeed) add('warn','backfeed',null,'负载正在向电源端回送能量。模拟电源已阻断倒灌，实际电源未必有这种保护。');
  if (r.voltage<-.001) add('danger','backfeed',null,'电源端承受反向电压，已超出普通电源的正常工作范围。');
  for(const p of circuit.parts) {
    const s=state.parts[p.id],id=p.id;
    if(s.burned) add('danger','burned',id,id+' 在 '+s.burnedAt.toFixed(3)+' s 达到模型失效温度，已按开路处理。即使冷却也不会恢复。');
    else if(s.temp>=80) add('warn','hot',id,id+' 的估算温度已达 80 °C 或更高。切断输出，观察它怎么冷却。');
    if(p.kind==='motor') {
      if(p.stalled && !s.burned && Math.abs(s.current)>1e-4)
        add('warn','stall',id,id+' 转不动，反电动势降到了零。电流还在流，绕组会发热。');
      if(s.lastFlyback!=null)
        add('danger','flyback',id,id+' 的感应电压触发了 24 V 虚拟钳位。先检查续流路径。实际峰值还取决于寄生参数和保护器件。');
    }
    if (p.kind==='capacitor' && Math.abs(s.voltage)>(p.rating??16))
      add('danger','overvoltage',id,id+' 内部电压已超过额定耐压，模型没有计算介质击穿后的电流。');
    if (s.peakCurrent>1.00001)
      add('warn','surge',id,id+' 曾出现超过 1 A 的电流。储能元件也能提供电流，电源限流不等于支路限流。');
  }
  const order={danger:0,warn:1,info:2};
  r.issues.sort((a,b)=>order[a.level]-order[b.level]);
}

// Pass null to initialize or replace all components. Reuse state through
// switch, supply and load changes. dt=0 observes without advancing time.
export function advance(circuit, previous, dt) {
  try {
    if (!Number.isFinite(dt)||dt<0||dt>.10000000001) throw Error('每次推进的时间应在 0 至 0.1 秒之间。');
    const {parts}=circuit;
    const signature=JSON.stringify([circuit.powered!==false,circuit.volts,circuit.limit,parts]);
    const dynamic=parts.some(p=>p.kind==='motor'||p.kind==='capacitor');
    const start=previous?.time??0;
    const state={time:start,parts:Object.create(null),signature,
      step:dynamic?(previous?.signature===signature?previous.step:projection):.1};
    for(const p of parts) {
      const old=previous?.parts[p.id];
      state.parts[p.id]=old?.kind===p.kind?{...old}:fresh(p);
      if (p.kind==='motor' && p.stalled) state.parts[p.id].omega=state.parts[p.id].rpm=0;
    }
    let left=dt,result,steps=0;
    do {
      if (++steps>10000) throw Error('电路变化过快，请缩短时间步长或简化接线。');
      const h=Math.min(left,state.step);
      const final=h===left;
      const r=solveNetwork(circuit,state.parts,h||projection/100,final);
      if(!r.ok)return r;
      const {next,change,until,failed}=update(parts,state.parts,r,h,state.time);
      if (h>projection && (change>1.25||until<h-1e-11)) {
        state.step=Math.max(projection,Math.min(until,change>1.25?h/change:h));
        continue;
      }
      state.parts=next;
      state.time+=h;
      left=Math.max(0,left-h);
      if (left<1e-13 && h) left=0;
      if(h) state.step=failed ? projection : dynamic ?
        Math.min(.01,Math.max(projection,h*Math.min(2,1/Math.max(.01,change)))) : .1;
      result=r;
      if (!left && (failed||!final)) continue;
      if (!left) break;
    } while(true);
    state.time=start+dt;
    diagnostics(circuit,state,result);
    return {ok:true,state,result};
  } catch(error) {
    return {ok:false,error:error.message};
  }
}
