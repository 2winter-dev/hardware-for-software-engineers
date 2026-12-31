const assert = require('node:assert/strict')
const {supply,uart,gate,photo,power}=require('../template/studio.js')
const near=(n,val)=>assert.ok(Math.abs(n-val)<1e-7, n+' should match '+val)
for (let x=0;x<8;x++){
 const a=x&1,b=x>>1&1,c=x>>2
 const g=gate(a,b,c)
 assert.equal(2*g.carry+g.sum,a+b+c)
}
for(let i=0;i<256;i++){
 const data=uart(i,9600,96000,false)
 assert.equal(data.byte,i)
 assert.equal(data.stop,1)
 assert.equal(uart(i,9600,96000,true).stop,0)
}
assert.notEqual(uart(65,19200,96000,false).byte,65)
for(const cap of [0,10]){
 const a=photo(30,0,cap)
 near(a.v,cap?1.65:2.475)
 near(a.tau,cap?75:0)
 near(photo(30,10000,cap).v,2.475)
}
near(supply(3.3,5,330).v,1.65)
near(supply(3.3,20,330).a,.01)
near(power(2,.5,1000).avg,3.15)
near(power(2,2,920).hours,200)
console.log('PASS 256 UART frames, framing faults, one-bit adder, RC, CV/CC and battery models')
