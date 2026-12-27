import assert from 'node:assert/strict';
import {solve} from '../models/dc.mjs';
import {validate,preset,presets,makePart,resistance,sweep,MAX_PARTS,rows} from '../models/kit.mjs';

const close=(actual,expected,tol=1e-9)=>assert.ok(Math.abs(actual-expected)<tol,actual+' vs '+expected);
const run=c=>{
  const checked=validate(JSON.parse(JSON.stringify(c)));
  assert.deepEqual(checked,c);
  const r=solve(checked);
  assert.ok(r.ok,r.error);
  return r;
};
const expected={
  lamp:[],probes:[],loading:[],cc:['limited'],rc:['open'],motor:[],jam:[],burn:['overload'],divider:[],parallel:[],open:['open'],short:['short','limited'],
  meter:['short','meter','limited'],heat:['overload'],reverse:['reverse','blocked'],
  zener:['breakdown'],bridge:[],empty:['open']
};
let points=0;
for(const key of Object.keys(presets)){
  const c=preset(key),r=run(c),trace=sweep(c);
  assert.deepEqual(r.issues.map(x=>x.code),expected[key],key);
  assert.equal(trace.length,121);
  for(const [i,sample] of trace.entries()){
    assert.ok(sample,key+' '+i);
    assert.ok(sample.amps>=0&&sample.amps<=c.limit+1e-10,key);
    assert.ok(!i||sample.amps>=trace[i-1].amps-1e-10,key);
    points++;
  }
  const point=trace[c.volts*10];
  close(point.amps,r.current);
  assert.equal(point.limited,r.limited);
  assert.equal(point.invalid,key==='reverse');
  assert.equal(point.danger,r.issues.some(x=>x.level==='danger'));
}
// Replay all three fault-isolation worksheets using the same solver as the lab.
const probes=preset('probes'),negative=run(probes);
const testMeter=probes.parts.find(p=>p.id==='V1');
[testMeter.a,testMeter.b]=[testMeter.b,testMeter.a];
const positive=run(probes);
close(negative.branches.V1.v,-1.374,.0005);
close(positive.branches.V1.v,-negative.branches.V1.v);
close(positive.branches.D1.i,negative.branches.D1.i);
const loading=preset('loading');
close(run(loading).branches.V1.v,3,.001);
loading.parts.find(p=>p.id==='S1').closed=true;
close(run(loading).branches.V1.v,2.5,.001);
const cc=preset('cc');
close(run(cc).branches.V1.v,1,.00001);
close(run(cc).voltage,1.005,.00001);
cc.volts=.8;
assert.equal(run(cc).limited,false);
close(run(cc).branches.V1.v,.7901,.0001);
const lamp=preset('lamp');
close(run(lamp).current,.00913504,1e-8);
lamp.limit=.01;
const sweepLamp=sweep(lamp);
assert.equal(sweepLamp.findIndex(x=>x.limited),54);
close(sweepLamp.at(-1).amps,.01);
close(run(preset('divider')).branches.V1.v,5*10/21,1e-6);
close(run(preset('short')).voltage,.015);
const bridge=preset('bridge');
const forward=run(bridge).branches.R1;
assert.ok(forward.i>0);
for(const sw of bridge.parts.filter(p=>p.kind==='switch'))sw.closed=!sw.closed;
const reverse=run(bridge).branches.R1;
close(reverse.i,-forward.i);
close(reverse.p,forward.p);
bridge.parts[1].closed=false;bridge.parts[0].closed=true;
const fault=run(bridge);
assert.equal(fault.limited,true);
assert.deepEqual(fault.issues.find(x=>x.code==='short').ids.sort(),['S1','S3','W1']);

// The meter supplies its own test current with other instruments removed.
assert.deepEqual(resistance([],'e1','a1'),{metal:true,value:0});
assert.equal(resistance([],'e1','f1').value,Infinity);
const series=[makePart([],'resistor','a1','a2',1)];
series.push(makePart(series,'resistor','c2','a3',29));
series.push(makePart(series,'ammeter','d1','d3'));
for(const [ohms,reading] of [[29,30],[30,31],[9999999,1e7],[1e7,Infinity]]){
  series[1].value=ohms;
  const measured=resistance(series,'a1','a3').value;
  if(reading===31)close(measured,reading);
  else assert.equal(measured,reading);
}
const holes=Array.from(rows).flatMap(row=>Array.from({length:17},(_,n)=>row+(n+1)));
const full=preset('empty');
for(let i=0;i<MAX_PARTS;i++)full.parts.push(makePart(full.parts,'wire',holes[2*i],holes[2*i+1]));
run(full);
full.parts.push(makePart(full.parts,'diode','n5','n6'));
assert.throws(()=>validate(full));
const invalid=[
  c=>c.volts=12.1,c=>c.volts=.07,c=>c.limit=0,c=>c.limit=.0005,c=>c.limit=1.1,
  c=>c.parts[0].a='p18',c=>c.parts[0].a='k2',c=>c.parts[0].a='c8',
  c=>c.parts[1].value=NaN,c=>c.parts[1].value=1e7+1,c=>c.parts[1].watts=0,
  c=>c.parts[2].kind='constructor',c=>c.parts[3].closed='false',
  c=>c.parts[4].id='W1',c=>c.parts[5].id='<svg>',c=>c.parts[0].color='red'
];
for(const change of invalid){
  const c=preset('lamp');change(c);assert.throws(()=>validate(c));
}
for(const [name,bad] of [
  ['rc',{value:0}],['rc',{value:1.5}],['rc',{value:10001}],['rc',{rating:125}],
  ['motor',{load:101}],['motor',{stalled:'false'}],['motor',{load:-1}]]){
  const c=preset(name);
  Object.assign(c.parts.find(p=>['capacitor','motor'].includes(p.kind)),bad);
  assert.throws(()=>validate(c));
}
close(resistance([makePart([],'motor','a1','f1')],'b1','g1').value,8);
assert.equal(resistance([makePart([],'capacitor','a1','f1')],'b1','g1').value,Infinity);
const clean=preset('lamp');clean.parts[0].label='ignored';clean.reading=999;
assert.deepEqual(validate(clean),preset('lamp'));
console.log('PASS lab · '+points+' sweep samples · presets, H-bridge, meter limits, import and occupancy');
