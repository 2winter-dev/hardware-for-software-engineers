// Independent numeric checks of the breadboard's teaching models.
// Run with node tests/dc.mjs. No Three.js, browser or test framework required.
import assert from 'node:assert/strict';
import {net, solve} from '../models/dc.mjs';

function near(actual, expected, tolerance = 1e-10) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < tolerance,
    `expected ${expected} ± ${tolerance}, found ${actual}`);
}
const P = 'p1', N = 'n1', X = 'a5', Y = 'g5';
const part = (id,kind,a,b,props) => ({id,kind,a,b,...props});
const R = (id,a,b,value,watts) => part(id,'resistor',a,b,{value,watts});
const W = (id,a,b) => part(id,'wire',a,b);
const has = (s,code,id) => s.issues.some(e => e.code === code && (!id || e.ids.includes(id)));
let count = 0;
function run(parts, settings = {}) {
  const input = {parts, volts:5, limit:1, positive:'P', negative:'N', ...settings};
  const s = solve(input);
  assert.ok(s.ok,s.error);
  ++count;
  const {positive, negative, volts, limit} = input;
  near(s.nodes[positive],s.voltage);
  near(s.nodes[negative],0);
  near(s.current,Math.min(limit,(volts - s.voltage) / 0.15),1e-9);
  assert.ok(s.current >= 0 && s.current <= limit + 1e-10);
  assert.ok(s.residual < 1e-9);
  const balance = Object.fromEntries(Object.keys(s.nodes).map(n => [n,0]));
  balance[positive] = -s.current;
  balance[negative] = s.current;
  let loadPower = 0;
  for (const e of parts) {
    const a=net(e.a),b=net(e.b);
    const {v,i,p} = s.branches[e.id];
    assert.ok(p >= 0);
    if (v != null) {
      near(v,s.nodes[a]-s.nodes[b]);
      near(p,i*v);
    }
    balance[a] += i;
    balance[b] -= i;
    loadPower += p;
  }
  for (const current of Object.values(balance)) near(current,0,1e-9);
  near(loadPower,s.current*s.voltage,2e-9);
  return s;
}

for(let col=1;col<=17;col++){
  for(const row of 'abcde') assert.equal(net(row+col),'T'+col);
  for(const row of 'fghij') assert.equal(net(row+col),'B'+col);
  assert.equal(net('p'+col),'P');
  assert.equal(net('n'+col),'N');
}
for(const bad of [null,'aa1','a','a0','a18','k1','x1','j-1']) assert.equal(net(bad),null);
for(const bad of [
  {volts:-1},{volts:Infinity},{volts:13},{limit:0},{limit:1.1},
  {positive:'T5',negative:'T5'}, {parts:[W('w','z9',Y)]},
  {parts:[W('w',P,X),W('w',X,N)]}, {parts:[part('d','unknown',P,N)]},
  {parts:[part('s','switch',P,N,{closed:'false'})]},
  ...[0,-10,1e8,NaN].map(value=>({parts:[R('r',P,N,value)]}))
]) assert.equal(solve({volts:5,limit:1,parts:[],...bad}).ok,false);

// Open and floating: the supply still has its open-circuit voltage, but an
// unreferenced island cannot be assigned an arbitrary absolute voltage.
{
  const s=run([W('w',P,X),part('s','switch',X,N,{closed:false}),R('r',Y,'a10',220)]);
  assert.ok(has(s,'open','s') && has(s,'floating','r'));
  near(s.current,0); near(s.branches.s.v,5);
  assert.equal(s.nodes.B5,null);
  assert.equal(s.branches.r.v,null);
  const q=run([part('v','voltmeter',P,X)]);
  assert.ok(has(q,'floating','v'));
  assert.equal(q.branches.v.v,null);
  assert.deepEqual(q.unreliableNodes,['T5']);
  const dangling=run([part('v','voltmeter',P,X),R('r',X,Y,220)]);
  assert.deepEqual(dangling.unreliableNodes.sort(),['B5','T5']);
  assert.deepEqual(s.unreliableNodes,[]);
  const gap=run([R('r',P,X,220),part('l','led','e6',N)]);
  assert.ok(has(gap,'open','l') && has(gap,'open','r'));
  const same=run([R('r',X,'e5',220)]);
  assert.ok(has(same,'bypass','r'));
  near(same.branches.r.i,0);
}

// Source, contact resistances, meter polarities and shunts.
{
  const s=run([W('w',P,X),R('r','c5',Y,100),part('a','ammeter',N,Y)]);
  near(s.current,5/100.4);
  near(s.branches.a.i,-s.current);
  assert.ok(!has(s,'meter'));
  assert.ok(!has(s,'overload'));
  const hot=run([R('r',P,N,100)],{volts:9});
  near(hot.branches.r.p,100*(9/100.15)**2);
  assert.ok(has(hot,'overload','r'));
  assert.ok(!has(run([R('r',P,N,100,1)],{volts:9}),'overload'));
  const shunted=run([R('r',P,X,100),W('w',P,X),R('b',X,N,100)]);
  assert.ok(has(shunted,'bypass','r') && !has(shunted,'short'));
  const meter=run([part('a','ammeter',P,X),R('r',P,X,220),R('b',X,N,100)]);
  assert.ok(has(meter,'meter','a') && !has(meter,'short'));
  const acrossString=run([R('r',P,X,330),part('d','led',X,Y),R('r2',Y,N,220),
    part('a','ammeter',X,'a3'),W('w','a3',N)],{volts:4,limit:.05});
  assert.ok(has(acrossString,'meter','a') && !has(acrossString,'short'));
  assert.ok(acrossString.issues.find(e=>e.code==='meter').message.includes('d、r2'));
  // A series ammeter feeds one of two parallel loads. The long way around
  // the circuit through the negative rail is not a shunted string.
  const parallel=run([part('a','ammeter',P,X),R('r',X,Y,330),W('w',Y,N),R('r2',P,N,220)]);
  assert.ok(!has(parallel,'meter'));
  const bridge=run([part('a','ammeter',X,Y),R('r1',P,X,100),R('r2',P,Y,100),
    R('r3',X,N,100),R('r4',Y,N,100)]);
  assert.ok(!has(bridge,'meter'));
  const blown=run([part('a','ammeter',P,N)],{limit:0.3});
  near(blown.voltage,0.06);
  assert.ok(has(blown,'meter','a') && has(blown,'short','a'));
  assert.ok(blown.issues.find(e=>e.code==='meter').message.includes('200 mA'));
  const short=run([W('w1',P,X),W('w2','b5',Y),W('w3','h5',N),W('stub','d5','e10')],{limit:0.1});
  near(short.current,0.1);
  near(short.voltage,0.015);
  assert.ok(short.limited && has(short,'limited'));
  assert.deepEqual(short.issues.find(e=>e.code==='short').ids,['w1','w2','w3']);
  const both=run([W('x',P,N),W('y','p2','n2')],{limit:0.5});
  near(both.branches.x.i,0.25);
  near(both.branches.y.i,0.25);
  assert.ok(has(both,'short','x') && has(both,'short','y'));
  assert.ok(has(run([W('w',P,N)],{volts:0}),'short','w'));
}

// Finite input impedance changes the divider, even with a reversed probe.
{
  const s=run([R('top',P,X,1e6),R('bottom',X,N,1e6),part('v','voltmeter',N,X)]);
  const bottom=1/(1/1e6+1/1e7);
  near(s.branches.v.v,-5*bottom/(1e6+0.15+bottom));
  assert.ok(!has(s,'floating'));
  const pair=run([part('v1','voltmeter',P,X),part('v2','voltmeter',X,N)]);
  near(pair.branches.v1.v,pair.voltage/2);
  near(pair.branches.v2.v,pair.voltage/2);
  assert.deepEqual(pair.unreliableNodes,[]);
  assert.ok(!has(pair,'floating'));
}

// Disconnected supply: P is now an ordinary strip between two resistors.
// The ohmmeter supplies 100 µA (or less at the 0.6 V compliance boundary).
{
  const test={positive:'T5',negative:'B5',volts:0.6,limit:0.0001};
  for (const value of [1,220,5999,6000,1e4,1e7]) {
    const s=run([R('r',X,Y,value)],test);
    near(s.voltage/s.current,value,1e-7);
    assert.equal(s.limited,value+0.15<6000);
  }
  const s=run([R('r1',X,P,1000),R('r2','p17',Y,220),R('r3',X,Y,10000)],test);
  near(s.voltage/s.current,1/(1/1220+1/10000),1e-8);
  assert.equal(s.nodes.N,null);
  near(run([W('w',X,Y)],test).voltage,5e-6);
  near(run([],test).current,0);
}

// One junction in series with an arbitrary resistance. Invert the active
// linear segment directly, including the model's weak parallel conductance.
for (const [kind,knee,r,reverse] of [
  ['led',1.8,20,false],['green',2.7,20,false],['diode',0.6,2,false],
  ['zener',0.6,2,false],['zener',5,5,true]
]) {
  for (const volts of [0.1,knee,knee+0.001,4,6,12]) for (const limit of [0.001,0.05,1]) {
    const s=run([R('r',P,X,220),part('d',kind,reverse?N:X,reverse?X:N)],{volts,limit});
    const on = volts > knee*(1+220.15e-9);
    const g = 1e-9 + (on?1/r:0), intercept = on?knee/r:0;
    const expected = Math.min(limit,(volts*g-intercept)/(1+220.15*g));
    near(s.current,expected);
    near(s.voltage,Math.min(volts-0.15*expected,220*expected+(expected+intercept)/g),1e-8);
    if(reverse) assert.equal(has(s,'breakdown'),on);
  }
}
{
  const reverse=run([R('r',P,X,470),part('d','led',N,X)],{volts:9});
  assert.ok(has(reverse,'reverse','d') && !has(reverse,'breakdown'));
  near(reverse.current,9/(470.15+1e9),1e-13);
  const z=run([part('z','zener',N,P)],{volts:12,limit:0.02});
  near(z.voltage,5.1,1e-6);
  assert.ok(has(z,'breakdown','z') && !has(z,'overload'));
  assert.ok(has(z,'ballast','z'));
  assert.ok(has(run([part('d','diode',P,N)]),'ballast','d'));
  const string=[part('d1','led',P,X),part('d2','led',X,Y)];
  const bare=run([...string,W('w',Y,N)],{volts:4,limit:.05});
  assert.ok(has(bare,'ballast','d1') && has(bare,'ballast','d2'));
  assert.ok(!has(run([...string,R('r',Y,N,330)]),'ballast'));
  assert.ok(!has(run([...string,part('q','diode',N,Y)]),'ballast'));
  const mixed=run([...string,part('z','zener',N,Y)],{volts:9});
  assert.ok(has(mixed,'ballast','z') && has(mixed,'ballast','d2'));
  const zHot=run([part('z','zener',N,P)],{volts:12,limit:0.15});
  assert.ok(has(zHot,'overload','z') && has(zHot,'breakdown','z'));
  assert.ok(has(run([part('d','led',P,N)]),'overload','d'));
  const s=run([R('r',P,X,330),part('d','led',X,N),part('g','green',X,N)]);
  assert.ok(has(s,'parallel','g'));
  assert.ok(s.branches.d.i>0.009 && s.branches.g.i<1e-8);
  const split=run([R('r1',P,X,330),part('d','led',X,N),R('r2',P,Y,220),part('g','green',Y,N)]);
  assert.ok(!has(split,'parallel') && !has(split,'ballast'));
  near(split.branches.r1.i + split.branches.r2.i,split.current);
}

// A non-series-parallel Wheatstone bridge, independently solved using the
// exact two-node determinant at 1 V, then scaled to the actual source.
for (const [a,b,c,d,e] of [[1,2,3,4,5],[220,330,220,330,470],[1e6,330,10,1e7,2200]]) {
  const aa=1/a+1/b+1/e, bb=1/c+1/d+1/e, det=aa*bb-1/e**2;
  const left=(bb/a+1/(e*c))/det, right=(aa/c+1/(e*a))/det;
  const load=(1-left)/a+(1-right)/c;
  for(const limit of [1,0.005]){
    const v=Math.min(5/(1+0.15*load),limit/load);
    const s=run([R('a',P,X,a),R('b',X,N,b),R('c',P,Y,c),R('d',Y,N,d),R('e',X,Y,e)],{limit});
    near(s.voltage,v); near(s.branches.e.i,v*(left-right)/e);
  }
}

// Finite, reproducible stress cases. Check every branch's constitutive law
// and KCL, plus power conservation above, independent of device iteration order.
let seed=1252026;
const rand=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0) / 2**32;
const pick=arr=>arr[Math.floor(rand()*arr.length)];
const kinds=['wire','resistor','switch','diode','led','green','zener','ammeter','voltmeter'];
for(let trial=0;trial<256;trial++){
  const holes=[P,N,...Array.from({length:1+Math.floor(rand()*8)},(_,i)=>'a'+(i+1))];
  const parts=Array.from({length:18},(_,i)=>part('p'+i,pick(kinds),pick(holes),pick(holes),
    {value:pick([1,47,330,1e6,1e7]),closed:rand()>0.5}));
  const supply={volts:rand()*12,limit:10**(-rand()*5)};
  const s=run(parts,supply), other=run([...parts].reverse(),supply);
  near(s.current,other.current,1e-9);
  near(s.voltage,other.voltage,1e-8);
  for(const {id,kind,value,closed} of parts){
    const {v,i}=s.branches[id];
    if(v===null) continue;
    const currents={
      resistor:v/value,wire:v/0.05,switch:closed?v/0.05:0,voltmeter:v/1e7,ammeter:v/0.2,
      led:v*1e-9+Math.max(0,v-1.8)/20,green:v*1e-9+Math.max(0,v-2.7)/20,
      diode:v*1e-9+Math.max(0,v-0.6)/2,zener:v*1e-9+Math.max(0,v-0.6)/2-Math.max(0,-5-v)/5
    };
    near(i,currents[kind]);
  }
}
console.log('PASS DC model · '+count+' operating points · topology, CV/CC, meters, diodes, bridge, KCL and power');
