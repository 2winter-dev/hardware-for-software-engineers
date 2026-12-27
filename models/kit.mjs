import {net, solve} from './dc.mjs';

export const tools = {
  select: ['选取', '', '点元件查看读数，也可以换孔、反接或拆下它。'],
  wire: ['跳线', 'W', '连接两个孔，绝缘线在空中交叉不会导通。'],
  resistor: ['电阻', 'R', '先放两只脚，再调整阻值和额定功率。'],
  switch: ['开关', 'S', '放好后点选，运行中也能切换通断。'],
  led: ['红 LED', 'D', '先点阳极长脚，再点阴极。记得串联限流电阻。'],
  green: ['绿 LED', 'G', '先点阳极长脚，再点阴极。和红灯比较正向压降。'],
  diode: ['硅二极管', 'Q', '先点阳极，再点有色环的阴极。'],
  zener: ['稳压管', 'Z', '先点阳极，再点带环的阴极。反向稳压需要限流。'],
  capacitor: ['无极性电容','C','两脚没有正负之分。选定容量和耐压后，用时间曲线看它充放电。'],
  motor: ['直流电机','M','交换两脚可以换向。给扇叶留出空间，单向驱动记得加续流二极管。'],
  voltmeter: ['电压档', 'V', '先点红笔，再点黑笔。并在元件两端，输入电阻 10 MΩ。'],
  ammeter: ['电流档', 'A', '先断开支路，再串入红、黑表笔。切勿跨接电源。'],
  ohm: ['通断 / Ω', '', '仿真电源已断开。点两个孔测等效电阻。其他表已移除，电容按开路、电机按静止绕组计算。']
};
export const colors = ['#e34b36','#202b3a','#2786df','#159662','#e6ac25','#9c60d7'];
export const ratings = [.125,.25,.5,1,2];
export const rows = 'pabcdefghijn';
export const validHole = h=>typeof h==='string' && /^[a-jpn](?:[1-9]|1[0-7])$/.test(h);
export const meters = k=>k==='voltmeter'||k==='ammeter';
export const polarized = k=>['led','green','diode','zener'].includes(k);
export const clone = x=>JSON.parse(JSON.stringify(x));
export const MAX_PARTS = 48;
export const presets = {
  lamp: ['第一盏灯','先运行，再拨动 S1。电压表并在灯的两端。',5,50,
    'wire p2 a2 0;resistor c2 c8 330;led e8 f8;switch h8 h14 1;wire j14 n14 1;voltmeter b8 i8'],
  rc: ['电容充放电','先让 C1 充电，等到约 5 秒。先断开 S1，再合上 S2，观察电流变号。',5,50,
    'wire p2 a2 0;switch b2 b5 1;resistor c5 c11 1000;capacitor e11 f11 1000;wire j11 n11 1;voltmeter a11 i11;resistor d11 d16 1000;switch e16 f16 0;wire j16 n16 1'],
  motor: ['电机起动与断电','运行后看电流先上升再回落。断开 S1，留意扇叶还能转多久。',5,1000,
    'wire p2 a2 0;switch c2 c10 1;motor e10 f10 0;diode i10 c16;wire b16 b10 2;wire j10 n10 1'],
  jam: ['扇叶碰撞与堵转','C1 挡住了扇叶。观察堵转电流，结束后把 C1 移开，再比较转速。',5,1000,
    'wire p2 a2 0;switch c2 c10 1;motor e10 f10 0;diode i10 c16;wire b16 b10 2;wire j10 n10 1;capacitor e7 f7 100;wire a7 a10 2;wire j7 n7 1'],
  burn: ['电阻升温与烧毁','R1 额定 0.25 W。先观察它发热，再切断输出，看温度和电流谁先降下来。',9,150,
    'wire p4 a4 0;resistor c4 c12 100;wire e12 n12 1'],
  probes: ['表笔与正负号','先看 V1 的负号。断电后选中 V1，交换两脚，再看灯的电流。',3.3,50,
    'wire p2 a2 0;resistor c2 c8 220;led e8 f8;wire j8 n8 1;voltmeter b8 b2'],
  loading: ['带负载的分压器','先读 V1，再合上 S1。R3 接到下臂后，中点还剩多少伏？',5,50,
    'wire p3 a3 0;resistor c3 c9 2000;resistor e9 f9 3000;wire j9 n9 1;voltmeter b9 i9;resistor d9 d15 6000;switch e15 f15 0;wire j15 n15 1'],
  cc: ['电源为什么限流','看 20 Ω 负载两端的 V1。把电源电压降到 0.8 V，留意 CC 何时变成 CV。',3.3,50,
    'wire p4 a4 0;resistor c4 c12 20;wire e12 n12 1;voltmeter b4 b12'],
  divider: ['分压与表内阻','两只 1 MΩ 电阻分 5 V。接上表后，中点还是 2.5 V 吗？',5,50,
    'wire p3 a3 0;resistor c3 c9 1000000;resistor e9 f9 1000000;wire j9 n9 1;voltmeter b9 i9'],
  parallel: ['红绿灯并联','拨动 S1 关掉红灯。比较电流表和两条支路的电流。',5,60,
    'ammeter p2 a2;wire b2 b11 2;switch c2 c5 1;resistor d5 d10 330;led e10 f10;wire j10 n10 1;resistor c11 c16 220;green e16 f16;wire j16 n16 1'],
  open: ['灯为什么没亮','R1 和 D1 差了一列。试着用跳线搭桥，再运行。',5,50,
    'wire p3 a3 0;resistor c3 c8 330;led e9 f9;wire j9 n9 1'],
  short: ['故障 · 跳线短路','只在模拟器里做。看端电压和限流，再断电拆下 W3。',5,100,
    'wire p3 a3 0;resistor c3 c9 330;led e9 f9;wire j9 n9 1;wire b3 g9 4'],
  meter: ['故障 · 电流档误接','电流表跨在电源上。只在模拟器里观察限流和超量程。',5,300,
    'wire p5 a5 0;resistor c5 c12 470;wire j12 n12 1;wire e12 f12 2;ammeter b5 i12'],
  heat: ['故障 · 电阻超功率','R1 是 100 Ω、0.25 W。把设定从 9 V 降到 3 V 再比较。',9,150,
    'wire p4 a4 0;resistor c4 c12 100;wire e12 n12 1'],
  reverse: ['故障 · LED 反压越限','反接 LED 时电流很小。看反压提示，再断电交换 D1 两脚。',9,30,
    'wire p3 a3 0;resistor c3 c10 470;led f10 e10;wire j10 n10 1'],
  zener: ['稳压管反向击穿','反接稳压管，串 330 Ω 限流。比较 4 V 和 12 V 下的管压降。',12,50,
    'wire p3 a3 0;resistor c3 c10 330;zener f10 e10;wire j10 n10 1;voltmeter b10 i10'],
  bridge: ['H 桥换向与直通','S1 和 S4 合上时，R1 上的电流朝哪边走？先断开这两个开关，再合上 S2 和 S3。',5,100,
    'switch p5 b5 1;switch p13 b13 0;switch i5 n5 0;switch i13 n13 1;wire e5 f5 2;wire e13 f13 2;resistor d5 d13 220;voltmeter g5 g13'],
  empty: ['空白面包板','选一个元件，点两个孔把它装上。电源已接好正负轨。',5,50,'']
};

export function makePart(parts, kind, a, b, option) {
  const prefix=tools[kind][1];
  let i=1;
  while(parts.some(p=>p.id===prefix+i))i++;
  const p={id:prefix+i,kind,a,b};
  if(kind==='resistor')Object.assign(p,{value:option??330,watts:.25});
  if(kind==='capacitor')Object.assign(p,{value:option??1000,rating:16});
  if(kind==='motor')Object.assign(p,{load:option??0,stalled:false});
  if(kind==='wire')p.color=colors[option]||colors[2];
  if(kind==='switch')p.closed=Boolean(option);
  return p;
}

export function preset(name){
  const [,,volts,ma,list]=presets[name],parts=[];
  if(list) for(const token of list.split(';')){
    const [kind,a,b,value]=token.split(' ');
    parts.push(makePart(parts,kind,a,b,Number(value)));
  }
  return {volts,limit:ma/1000,parts};
}

// Accept circuit data only. Never trust file-provided labels, styles, readings or HTML.
export function validate(obj){
  const inRange=(n,low,high)=>Number.isFinite(n)&&n>=low&&n<=high;
  if(!obj || !inRange(obj.volts,0,12) || !inRange(obj.limit,.001,1) ||
     !Number.isInteger(obj.volts*10) || Math.abs(obj.limit*1000-Math.round(obj.limit*1000))>1e-10 ||
     !Array.isArray(obj.parts) || obj.parts.length>MAX_PARTS)throw Error('电源参数或元件数量不符合实验台范围。');
  const ids=new Set(),used=new Set();
  const parts=obj.parts.map(p=>{
    if(!p || typeof p.kind!=='string' || !Object.hasOwn(tools,p.kind) || !tools[p.kind][1] || typeof p.id!=='string' ||
      !new RegExp('^'+tools[p.kind][1]+'[1-9][0-9]?$').test(p.id) || ids.has(p.id))throw Error('元件型号或编号无效。');
    ids.add(p.id);
    for(const h of [p.a,p.b]){
      if(!validHole(h)||used.has(h))throw Error('孔号无效或同一个孔插了两只脚。');
      used.add(h);
    }
    const item={id:p.id,kind:p.kind,a:p.a,b:p.b};
    if(p.kind==='wire'){
      if(!colors.includes(p.color))throw Error('跳线颜色不在色卡里。');
      item.color=p.color;
    }
    if(p.kind==='resistor'){
      if(!Number.isInteger(p.value)||!inRange(p.value,1,1e7)||!ratings.includes(p.watts))throw Error('电阻值或功率不在可选范围。');
      Object.assign(item,{value:p.value,watts:p.watts});
    }
    if(p.kind==='capacitor'){
      if(!Number.isInteger(p.value)||!inRange(p.value,1,10000)||![6.3,10,16,25].includes(p.rating))throw Error('请核对电容量和耐压。');
      Object.assign(item,{value:p.value,rating:p.rating});
    }
    if(p.kind==='motor'){
      if(!Number.isInteger(p.load)||!inRange(p.load,0,100)||typeof p.stalled!=='boolean')throw Error('请核对电机负载和堵转设置。');
      Object.assign(item,{load:p.load,stalled:p.stalled});
    }
    if(p.kind==='switch'){
      if(typeof p.closed!=='boolean')throw Error('开关状态无效。');
      item.closed=p.closed;
    }
    return item;
  });
  return {volts:obj.volts,limit:Math.round(obj.limit*1000)/1000,parts};
}

export function resistance(parts,a,b){
  const positive=net(a),negative=net(b);
  if(positive===negative)return {value:0,metal:true};
  const scan=solve({positive,negative,volts:.6,limit:.0001,parts:parts.filter(p=>!meters(p.kind)).map(p=>
    p.kind==='motor'?{...p,stalled:true}:p)});
  if(!scan.ok)return {error:scan.error};
  const r=scan.current>1e-12?scan.voltage/scan.current:Infinity;
  // Avoid a false open or missed beep at the exact range boundaries.
  for (const cut of [30,1e7]) if(Math.abs(r-cut)<=cut*1e-10)return {value:cut,metal:false};
  return {value:r>1e7?Infinity:r,metal:false};
}


// Re-solve static operating points. These samples have no time axis.
export function sweep({parts,limit}){
  return Array.from({length:121},(_,j)=>{
    const r=solve({parts,limit,volts:j/10});
    if(!r.ok)return null;
    return {amps:r.current,limited:r.limited,danger:r.issues.some(x=>x.level==='danger'),
      invalid:r.issues.some(x=>x.code==='reverse')};
  });
}
