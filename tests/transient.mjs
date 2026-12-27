// Closed forms use ideal initial conditions. Backward Euler is deliberately
// dissipative; compare with physical tolerances, then check exact KCL and power.
import assert from 'node:assert/strict';
import {solve} from '../models/dc.mjs';
import {advance} from '../models/transient.mjs';

let steps=0;
const P='p1',N='n1',X='a1',Y='a2';
const circuit=(...parts)=>({volts:5,limit:1,parts});
const part=(id,kind,a,b,options)=>({id,kind,a,b,...options});
const cap=(a,b,value=1000)=>part('C1','capacitor',a,b,{value,rating:10});
const motor=(a=P,b=N)=>part('M1','motor',a,b,{load:0,stalled:false});
const resistor=(a,b,value)=>part('R1','resistor',a,b,{value,watts:.25});
const near=(actual,expected,tol=1e-9)=>assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<tol,
  'expected '+expected+' ± '+tol+', found '+actual);
const has=(frame,code)=>frame.result.issues.some(item=>item.code===code);
function tick(c,frame,dt=.1){
  const x=advance(c,frame?.state,dt);
  assert.ok(x.ok,x.error);
  const r=x.result;
  assert.ok(r.residual<1e-9 && r.current>=0 && r.current<=c.limit+1e-10);
  const p=Object.values(r.branches).reduce((sum,b)=>sum+b.p,0);
  near(p,r.voltage*r.current,1e-7);
  near(x.state.time,(frame?.state.time??0)+dt);
  for(const s of Object.values(x.state.parts)){
    assert.ok(s.heat>=0 && s.energy>=0);
    assert.ok(s.temp===null || s.temp>=25);
  }
  steps++;
  return x;
}
function run(c,n,x){
  while(n--) x=tick(c,x);
  return x;
}
for (const dt of [-1,.11,NaN,Infinity]) assert.equal(advance(circuit(),null,dt).ok,false);
for (const p of [cap(P,N,0),{...motor(),load:101},{...motor(),stalled:'on'}])
  assert.equal(advance(circuit(p),null,.001).ok,false);

// 1 s RC time constant. A voltmeter remains on an isolated, charged island.
{
  const c=circuit(resistor(P,X,1000),cap('b1',N),part('V1','voltmeter','c1','n2'));
  const start=tick(c,null,0);
  near(start.state.parts.C1.voltage,0);
  near(start.result.current,5/1000.35,1e-8);
  const x=run(c,10,start);
  const vc=x.state.parts.C1.voltage;
  near(vc,5*(1-Math.exp(-1)),.01);
  near(x.state.parts.C1.energy,.0005*vc*vc);
  near(x.result.branches.C1.v,vc+.2*x.result.branches.C1.i);
  assert.equal(start.state.time,0);
  c.powered=false;
  const hold=tick(c,x);
  assert.equal(hold.result.voltage,null);
  assert.equal(hold.result.nodes.T1,null);
  near(hold.result.branches.V1.v,vc,.0001);
  assert.ok(hold.result.branches.C1.p<0);
  // Disable the source and close a separate discharge path.
  c.parts.push(part('R2','resistor','d1','n3',{value:1000}));
  const discharge=run(c,10,hold);
  near(discharge.state.parts.C1.voltage,vc/Math.E,.01);
  assert.ok(discharge.result.branches.C1.i<0);
  assert.equal(discharge.result.current,0);
  assert.equal(solve(circuit(cap(P,N))).current,0);
}

// CC charging with 10 mA: ΔV = I Δt / C. Lowering the set voltage cannot
// absorb charge. A shunt now sees the discharge current on top of the limit.
{
  const c=circuit(cap(P,N));c.limit=.01;
  const x=tick(c,null);
  assert.equal(x.result.limited,true);
  near(x.state.parts.C1.voltage,1);
  c.volts=.5;
  const reverse=tick(c,x);
  assert.ok(has(reverse,'backfeed'));
  near(reverse.state.parts.C1.voltage,1);
  near(reverse.result.current,0);
  c.parts.push(part('W1','wire','p2','n2'));
  const spike=tick(c,reverse,0);
  assert.ok(has(spike,'short')&&has(spike,'surge'));
  near(spike.result.branches.W1.i,(1+.01*.2)/.25,1e-5);
  const end=tick(c,spike);
  near(end.result.branches.W1.i,.01);
  assert.ok(end.state.parts.W1.peakCurrent>4);
  const high=run({...circuit(cap(P,N,1)),volts:12},1);
  assert.ok(has(high,'overvoltage'));
}

// Series capacitor network and a charge-sharing loop independent of the rails.
{
  const c=circuit(cap(P,X),part('C2','capacitor','b1',N,{value:2000,rating:16}));
  const x=tick(c,null);
  near(x.state.parts.C1.voltage,10/3,.001);
  near(x.state.parts.C2.voltage,5/3,.001);
  const q=circuit(cap(P,N),part('C2','capacitor',X,Y,{value:1000,rating:16}),
    part('S1','switch','p2','b1',{closed:false}),part('W1','wire','n2','b2'));
  const before=tick(q,null);
  q.powered=false;
  q.parts[2].closed=true;
  const after=tick(q,before);
  near(after.state.parts.C1.voltage,2.5,.001);
  near(after.state.parts.C2.voltage,2.5,.001);
  near(after.state.parts.C1.energy+after.state.parts.C2.energy,before.state.parts.C1.energy/2,1e-6);
}

// Exact first-order thermal solution, latching, open-branch redistribution,
// cooling after supply isolation, then replacement with an undamaged part.
{
  const c=circuit(resistor(P,N,100),part('R2','resistor','p2','n2',{value:1000}));
  c.volts=9;
  const p=solve(c).branches.R1.p;
  const x=run(c,20);
  near(x.state.parts.R1.temp,25+300*p*(1-Math.exp(-2/6)));
  assert.ok(has(x,'overload')&&has(x,'hot'));
  const failed=run(c,50,x),r=failed.state.parts.R1;
  near(r.burnedAt,-6*Math.log(1-155/(300*p)));
  assert.ok(has(failed,'burned')&&r.burned);
  near(failed.result.current,9/1000.15);
  near(failed.result.branches.R1.i,0);
  near(failed.result.branches.R1.v,failed.result.voltage);
  const cooled=run({...c,powered:false},10,failed);
  near(cooled.state.parts.R1.temp,25+(r.temp-25)*Math.exp(-1/6));
  assert.ok(tick(c,cooled).state.parts.R1.burned);
  assert.ok(!tick(c,null).state.parts.R1.burned);
  assert.ok(!run({...c,volts:3},100).state.parts.R1.burned);
  const led=run({...circuit(part('D1','led',P,N)),limit:.05},20);
  assert.ok(led.state.parts.D1.burned);
  near(led.result.current,0);
}

// Locked shaft has no back EMF. Compare with the exact RL startup, then
// with the long-run free speed predicted by the steady torque balance.
{
  const c=circuit({...motor(),stalled:true});
  const locked=tick(c,null,.0005);
  near(locked.result.current,(5/8.15)*(1-Math.exp(-8.15*.0005/.004)),.002);
  near(locked.state.parts.M1.rpm,0);
  assert.ok(has(locked,'stall'));
  const hot=run(c,120);
  assert.ok(has(hot,'burned'));
  near(hot.result.current,0);
  c.parts[0].stalled=false;
  const free=run(c,20);
  const expected=5/(8.15+.01**2/1e-6);
  near(free.result.current,expected,.00001);
  near(free.state.parts.M1.omega,.01*expected/1e-6,.01);
  near(free.state.parts.M1.heat,8*expected**2,.00001);
  near(solve(c).current,expected);
  assert.ok(free.state.parts.M1.peakCurrent>.58 && free.state.parts.M1.angle>0);
  const heavy=run(circuit({...motor(),load:100}),20);
  assert.ok(heavy.result.current>expected && heavy.state.parts.M1.rpm<free.state.parts.M1.rpm);
  const reversed=run(circuit(motor(N,P)),20);
  near(reversed.state.parts.M1.rpm,-free.state.parts.M1.rpm,1e-5);
}

// Opening a loaded winding: with the diode there is a local, dissipative
// loop. Without it a virtual clamp flags risk and bounds the computation.
for(const diode of [true,false]){
  const c=circuit(motor());
  if(diode)c.parts.push(part('Q1','diode','n2','p2'));
  const before=tick(c,null);
  c.powered=false;
  const off=tick(c,before,0);
  assert.equal(has(off,'flyback'),!diode);
  near(off.state.parts.M1.energy,before.state.parts.M1.energy);
  near(off.state.parts.M1.current,before.state.parts.M1.current);
  if(diode){
    assert.ok(off.result.branches.Q1.i>.3);
    near(off.result.branches.Q1.i,off.result.branches.M1.i);
    assert.ok(off.result.branches.M1.p<0);
  }else{
    assert.ok(off.result.branches.M1.v < -24 && off.result.branches.M1.v > -25);
    near(off.result.branches.M1.i,0);
  }
  const coast=run(c,4,off);
  assert.ok(coast.state.parts.M1.rpm>0 && coast.state.parts.M1.rpm<before.state.parts.M1.rpm);
  assert.ok(coast.state.parts.M1.energy<before.state.parts.M1.energy);
  assert.equal(has(coast,'flyback'),!diode);
}
console.log('PASS transient · '+steps+' intervals · RC, CC, floating loops, heat, failure, motor, flyback');
