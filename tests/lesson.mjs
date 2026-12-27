import assert from 'node:assert/strict';
import {lesson} from '../models/lesson.mjs';
import {preset,makePart,clone} from '../models/kit.mjs';
import {solve} from '../models/dc.mjs';
import {collisions} from '../models/clearance.mjs';

const lamp=preset('lamp'),c=preset('empty');
const tip=()=>lesson(c);
for(const [i,p] of lamp.parts.entries()){
  assert.equal(tip().step,i+1);
  assert.equal(tip().kind,p.kind);
  assert.deepEqual(tip().pair,[p.a,p.b]);
  c.parts.push(clone(p));
}
assert.equal(tip().action,'run');
function checkLight(){
  assert.equal(collisions(c.parts).length,0);
  const on=lesson(c,solve(c),true);
  assert.ok(on.lit);
  assert.match(on.text,/1\.98 V/);
  assert.match(on.text,/9\.135 mA/);
}
checkLight();
const [w,r,d,s,,v]=c.parts;
for(const p of [d,v]){
  [p.a,p.b]=[p.b,p.a];
  assert.equal(tip().action,'flip');
  [p.a,p.b]=[p.b,p.a];
}
s.closed=false;
assert.equal(lesson(c,solve(c),true).id,s.id);
assert.equal(lesson(c,solve(c),false).action,'disconnect');
s.closed=true;
r.value=1000;assert.equal(tip().action,'resistor');r.value=330;
c.limit=.01;assert.equal(tip().action,'supply');c.limit=.05;
c.parts.push(makePart(c.parts,'wire','b2','d2'));
assert.equal(tip().action,'remove');c.parts.pop();
c.parts.pop();
r.b='b8';
const [a,b]=tip().pair;
assert.notEqual(a,'b8');
c.parts.push({...v,a,b});
w.a='p3';w.b='b2';
[r.a,r.b]=[r.b,r.a];
c.parts.reverse();
checkLight();
assert.equal(tip().action,'run');
console.log('Guided lamp on alternative contacts, polarity, switch, settings and faults OK');
