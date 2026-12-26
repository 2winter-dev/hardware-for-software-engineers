/* The SVG panels and the optional 3D view share the same sample and calculations. */
(() => {
  'use strict';
  const section=document.querySelector('.sim');
  const n=Number(section.dataset.model), bench=section.querySelector('.bench');
  const accent='var(--accent)', ink='var(--ink-soft)', muted='var(--muted)', orange='var(--warn)';
  const fmt=(v,k=2)=>Number(v).toFixed(k);
  const path=(d,c=accent,w=2.5,extra='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linejoin="round" ${extra}/>`;
  const tx=(x,y,t,c=ink,size=15,anchor='middle')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${c}">${t}</text>`;
  const dot=(x,y,r=5,c=accent)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const box=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}"/>`;
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const dash='stroke-dasharray="5 4"';
  const graph=(v,t)=>path('M50 25V163H497',muted,1.4)+tx(49,18,v,muted,13)+tx(492,185,t,muted,13,'end');
  const choice=(label,values,i=0)=>({label,values,init:i});
  const scale=(label,min,max,step,init,unit)=>({label,min,max,step,init,unit});
  const probes=['a4 ↔ e4','a4 ↔ a5','e4 ↔ f4','f4 ↔ j4'];
  let nearby=false;
  const history=[];
  const models={
    1:{
      fields:[scale('电源电压',1.5,5,0.1,3.3,'V'),choice('串联电阻',['100 Ω','150 Ω','220 Ω','330 Ω','470 Ω','1 kΩ'],2),choice('开关',['闭合','断开'])],
      rule:'假设红 LED 导通时压降恒为 2.0 V，目标上限 10 mA。光晕仅示意强弱，忽略器件温度和电源内阻。',
      draw([u,r,off]){
        r=[100,150,220,330,470,1000][r];
        const a=off?0:Math.max(0,(u-2)/r), tone=a>.010001?orange:accent;
        const wire='M68 94V48H145M191 48H247l7-10 13 20 13-20 13 20 13-20 7 10H431V86M431 112V154H68V111';
        return {
          pic:path(wire,ink)+path('M48 94H88M57 111H79',ink,3)+tx(39,86,'+')+tx(39,122,'−')+tx(109,107,u+' V')+
            path(off?'M145 48L187 22':'M145 48H191',ink)+dot(145,48,4)+dot(191,48,4)+tx(168,79,off?'开路':'闭合')+
            tx(280,25,r+' Ω')+(a?path(wire,tone,3.8,`class="anim-flow" style="animation-duration:${Math.max(.6,.009/a)}s"`):'')+
            `<g opacity="${Math.min(.54,a*46)}">${dot(431,100,34,'#fd5734')}</g>`+
            path('M414 86H448L431 112ZM413 112H449M454 92l16-12h-7m7 0-2 7m-14 18 16-12h-7m7 0-2 7',ink)+
            tx(251,115,fmt(a*1000)+' mA',tone,24)+tx(430,181,'红 LED',muted,14),
          metrics:[['回路电流',fmt(a*1000)+' mA'],['电阻发热',fmt(a*a*r*1000,1)+' mW'],['电源输出',fmt(u*a*1000,1)+' mW']],
          text:off?'开关断开，回路中没有持续电流。此时仍能在电源两端测到电压。':u<=2?'按这个近似模型，电压不足以点亮红灯。':`I = (${u} V − 2.0 V) ÷ ${r} Ω ≈ ${fmt(a*1000)} mA。${a>.010001?'超出目标，请增大电阻后再考虑接线。':'电阻两端承担了 '+fmt(u-2)+' V 的压降。'}`
        };
      }
    },
    2:{
      fields:[scale('电阻 R',1,20,1,10,'kΩ'),scale('电容 C',1,20,1,10,'µF'),scale('观察时刻',0,500,1,100,'ms')],
      rule:'起点为 0 V，理想电源在 t = 0 时跳到 3.3 V。用默认的 R 和 C，先观察 100 ms（τ），再试 200 ms（2τ）。',
      draw([r,c,t]){
        const tau=r*c, f=x=>3.3*(1-Math.exp(-x/tau)), y=x=>163-38*f(x), x=50+t*.86;
        return {pic:graph('3.3 V',t>395?'':'500 ms')+path('M50 37.6H480',muted,1,dash)+
          path('M50 163'+seq(500,i=>` L${50+(i+1)*.86} ${y(i+1)}`))+
          path(`M${x} 163V${y(t)}H50`,orange,1.4,dash)+dot(x,y(t),5,orange)+tx(x,181,t+' ms',orange,12)+
          dot(50+tau*.86,y(tau),4)+tx(64+tau*.86,108,'τ',accent,17),
          metrics:[['时间常数',tau+' ms'],['电容电压',fmt(f(t))+' V'],['充电比例',fmt(f(t)/.033,1)+'%']],
          text:`τ = ${r} kΩ × ${c} µF = ${tau} ms。现在经过 ${fmt(t/tau)} τ，U = 3.3 × (1 − exp(−t/τ))。`};
      }
    },
    3:{
      fields:[scale('开路电压',6.4,8.4,.1,7.4,'V'),scale('总串联电阻',10,250,10,100,'mΩ'),scale('负载电流',0,10,.1,4,'A')],
      rule:'纸上估算，电阻包含电池、接头和往返导线。假设负载至少需要 6 V，忽略温度、保护动作和动态响应。不要用电池制造大电流。',
      draw([v,r,i]){
        // All slider combinations give whole millivolts. Compare in that unit.
        const lossMV=Math.round(i*r), terminalMV=Math.round(v*1000)-lossMV;
        const lost=lossMV/1000, u=terminalMV/1000;
        const bar=(y,v,label,c)=>tx(95,y+20,label,ink,14,'end')+box(105,y,40*v,30,c)+tx(115+40*v,y+20,fmt(v,3)+' V',ink,13,'start');
        return {pic:bar(42,v,'开路',muted)+bar(108,u,'带载',u<6?orange:accent)+path('M345 26v123',orange,1.6,dash)+tx(345,172,'6 V 门槛',orange),
          metrics:[['端电压',fmt(u,3)+' V'],['路径压降',fmt(lost,3)+' V'],['路径发热',fmt(lost*i)+' W']],
          text:`U = ${v} V − ${i} A × ${fmt(r/1000,3)} Ω = ${fmt(u,3)} V。${u<6?'跌破门槛，负载可能复位。':u===6?'恰好在门槛上，没有余量。':'还剩 '+fmt(u-6,3)+' V 余量。'} 电流加倍，路径发热会变成四倍。`};
      }
    },
    5:{
      fields:[scale('输入电压',0,5,.05,1.6,'V'),choice('示例门限',['0.25 / 0.75 VDD','0.30 / 0.70 VDD'])],
      rule:'两种假设的 3.3 V 数字输入。仅示意逻辑保证范围，超过电源电压一律提示核查耐压。具体值看器件手册。',
      draw([v,m]){
        const l=m ? .99 : .825,h=m ? 2.31 : 2.475,x=u=>40+u*88;
        const zones=[[0,l,'低',accent],[l,h,'不确定',muted],[h,3.3,'高',accent],[3.3,5,'检查耐压',orange]];
        return {pic:zones.map(([a,b,t,c])=>`<g opacity=".14">${box(x(a),66,x(b-a)-41,56,c)}</g>`+tx(x((a+b)/2),100,t,c)).join('')+
          [0,l,h,3.3,5].map(u=>tx(x(u),151,+fmt(u,3)+' V',muted,13)).join('')+
          path(`M${x(v)} 50v78`,ink)+dot(x(v),50,5,ink)+tx(x(v),33,fmt(v)+' V'),
          metrics:[['保证为低','≤ '+fmt(l,3)+' V'],['保证为高','≥ '+fmt(h,3)+' V'],['判断',v>3.3?'越界':v<=l?'0':v>=h?'1':'无保证']],
          text:v>3.3?'已经超出本例供电范围。先断开，确认绝对最大额定值与电平转换方案。':v>l&&v<h?'输入落在两个门限之间。即使今天读到了 1，也不能据此保证下次的读数。':'离最近逻辑边界还有 '+fmt(v<=l?l-v:v-h,3)+' V。考虑噪声后，余量越小越容易误判。'};
      }
    },
    7:{
      fields:[scale('字节值',0,255,1,65,''),choice('波特率',['9600','57600','115200'],2),scale('采样时隙',1,10,1,2,'')],
      rule:'UART 8N1，线路空闲为高。拖动采样时隙，让光标依次经过每一位中心。图的横轴以位为单位。',
      draw([byte,b,s]){
        const rate=[9600,57600,115200][b],bits=[0,...Array.from({length:8},(_,i)=>byte>>i&1),1],names=['起始',...Array.from({length:8},(_,i)=>'D'+i),'停止'];
        return {pic:box(40+(s-1)*44,16,44,157,'var(--soft)')+seq(10,i=>path('M'+(40+i*44)+' 45v89',muted,.8,dash)+tx(62+i*44,34,names[i],muted,13)+tx(62+i*44,161,bits[i],accent,17))+
          path('M14 60H40'+bits.map(v=>`V${v?60:121}h44`).join('')+'H508')+path('M'+(18+s*44)+' 45v90',orange,1.5)+dot(18+s*44,bits[s-1]?60:121,5,orange),
          metrics:[['字节','0x'+byte.toString(16).padStart(2,'0').toUpperCase()],['每位',fmt(1e6/rate)+' µs'],['整帧',fmt(1e7/rate)+' µs']],
          text:`从起始沿起算，第 ${s} 个时隙的中点在 ${fmt(1e6*(s-.5)/rate)} µs，${names[s-1]} 位为 ${bits[s-1]}。数据按低位先发，反过来写成二进制就是 ${byte.toString(2).padStart(8,'0')}。`};
      }
    },
    8:{
      fields:[scale('输入电压',0,3.3,.01,1,'V'),choice('分辨率',['2 位','3 位','4 位','8 位','12 位'],1)],
      rule:'单极性理想 ADC，满量程 3.3 V，按区间向下取整，满量程封顶。实际 ESP32 要看衰减设置、有效量程和校准。',
      draw([v,m]){
        const levels=2**[2,3,4,8,12][m],code=Math.min(levels-1,Math.floor(v*levels/3.3)),step=3.3/levels;
        return {pic:graph('码 '+(levels-1),'3.3 V')+path('M50 163L480 36',muted,1,dash)+
          path(levels>256?'M50 163L480 36':'M50 163'+seq(levels,i=>`V${163-127*i/(levels-1)}H${50+430*(i+1)/levels}`))+
          dot(50+430*v/3.3,163-127*code/(levels-1),5,orange)+tx(76,50,levels>256?'当前比例下阶梯近似直线':'',muted,13,'start'),
          metrics:[['量化区间',levels],['每格',fmt(step*1000,3)+' mV'],['输出码',code]],
          text:`输入落在 ${fmt(code*step,5)} V 到 ${fmt((code+1)*step,5)} V 这一格。多一位会把每格的宽度减半，不能保证噪声也减半。`};
      }
    },
    9:{
      fields:[choice('观察对象',['空板测通断','LED 回路']),choice('两支表笔',probes),choice('观察层',['外壳','内部金属夹'])],
      rule:'用空板比较同列、相邻列和跨槽的两孔。切到 LED 回路后，顺着电阻找到第 8 列，再看 LED 两脚。实际测通断前先断电。',
      draw([wired,p,open]){
        const pts=[[[4,0],[4,4]],[[4,0],[5,0]],[[4,4],[4,5]],[[4,5],[4,9]]][p],same=p===0||p===3;
        const x=c=>43+c*31,y=r=>21+14*r+(r>4?16:0);
        let pic=seq(10,r=>tx(37,y(r)+4,'abcdefghij'[r],muted,12)+seq(14,j=>dot(x(j+1),y(r),3,muted)));
        if(open) pic+=seq(28,i=>path(`M${x(1+i%14)} ${y(i<14?0:5)}v56`,'#bb883a',8,'opacity=".55"'));
        pic+=wired?path('M167 21V49H199l5-6 10 12 10-12 10 12 10-12 10 12 5-6H291V77H353V21',accent,4)+dot(322,77,11,'#e34236')+box(198,21,62,19,'var(--panel)')+tx(229,36,'220 Ω')+tx(167,13,'+',orange)+tx(353,13,'−')+tx(322,91,'LED',ink,12):pts.map(([c,r],i)=>dot(x(c),y(r),6,i&&!same?orange:accent)).join('');
        pic+=seq(14,i=>tx(x(i+1),184,i+1,muted,12));
        return {pic,scene:{open:!!open,probe:p,wired:!!wired},
          metrics:wired?[['输入','第 4 列'],['中间节点','第 8 列'],['回流','第 10 列']]:[['表笔',probes[p]],['金属夹',same?'同一片':'两片'],['通断档',same?'应响':'不响']],
          text:wired?'从 + 轨到第 4 列，电阻跨到第 8 列。LED 阳极接第 8 列，阴极接第 10 列，由跳线返回 − 轨。空板时才能按孔位直接判断通断。':['两孔相距四格，却落在同一片金属夹上。','只隔一个孔距，已经换了列。','中槽把同一列分成上下两组。','下面五孔也共享一片金属夹。'][p]};
      }
    },
    14:{
      fields:[scale('高电平脉宽',1300,1700,10,1500,'µs'),choice('周期',['20 ms','25 ms'])],
      rule:'示意舵盘使用假设的标定斜率，1500 µs 为中位，每 10 µs 偏转 1°。图中两种周期仅作比较，实机按手册和本章示例设置。',
      draw([us,t]){
        const ms=t?25:20,angle=(us-1500)/10;
        return {pic:path('M20 118H38V58h'+us*.012+'V118H'+(38+ms*12)+'V58h'+us*.012+'V118h15')+
          tx(62,38,us+' µs',accent)+tx(38+ms*6,151,ms+' ms')+dot(439,109,58,'var(--soft)')+dot(439,109,8)+
          path('M439 109V45',muted,1,dash)+path('M439 109V53',accent,8,`transform="rotate(${angle} 439 109)"`),
          metrics:[['频率',1000/ms+' Hz'],['占空比',fmt(us/10/ms)+'%'],['示意偏角',angle+'°']],
          text:`两次脉冲的间隔为 ${ms} ms。保持 ${us} µs 不变，改变周期，占空比会变，模型的目标位置保持不变。`};
      }
    },
    15:{
      fields:[scale('白卡距离',0,450,1,300,'mm'),choice('测量状态',['正常','超时'])],
      rule:'依次送入 300、221、199、221、250 mm。两次 221 mm 的结果相同吗？试试在靠近时切到超时。指针偏角与距离比例仅作示意。',
      draw([d,fail]){
        const valid=!fail&&d>=50&&d<=1000;
        nearby=valid&&(d<=200||(nearby&&d<250));
        const single=valid&&d<=200,us=nearby?1650:1500;
        return {pic:box(48,77,48,36,ink)+(valid?path('M96 95H'+(108+d*.78),accent,3,dash):'')+box(108+d*.78,37,9,115,muted)+
          tx(72,137,'ToF')+tx(256,25,fail?'超时':d+' mm')+tx(260,174,nearby?'靠近 · 1650 µs':'待机 · 1500 µs',accent),
          sample:[fail?'超时':d,single,nearby],scene:{distance:d,us,fail:!valid},
          metrics:[['单门槛',single?'靠近':'待机'],['双门槛',nearby?'靠近':'待机'],['脉宽',us+' µs']],
          text:!valid?'本次样本无效，清除记忆并请求待机。':d>200&&d<250?'在 200 与 250 mm 之间，双门槛版沿用上次状态。单门槛版已经回到待机。':nearby?'距离 ≤ 200 mm，两种算法都请求靠近。':'距离 ≥ 250 mm，两种算法均回到待机。'};
      }
    }
  };
  const model=models[n], is3D=[9,15].includes(n);
  const field=f=>`<label><span>${f.label}${f.values?'':'<output></output>'}</span>${f.values?
    '<select>'+f.values.map((v,k)=>`<option value="${k}" ${k===f.init?'selected':''}>${v}</option>`).join('')+'</select>':
    `<input type="range" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.init}">`}</label>`;
  bench.innerHTML=`
    <div class="scene" hidden><div class="viewport"></div>
      <div class="scene-tools"><span>拖动旋转</span><button class="flat">平面图</button><button data-camera="plan">俯视</button><button data-camera="home">复位视角</button></div>
    </div>
    <svg class="plot" role="img" viewBox="0 0 520 194"></svg>
    <div class="knobs">${model.fields.map(field).join('')}</div>
    ${n===15?'<div class="samples"><span>送入样本</span>'+[300,221,199,201,198,250].map(mm=>`<button>${mm}</button>`).join('')+'</div>':''}
    <div class="measurements" aria-live="polite"></div>
    <div class="interpret"></div>
    ${n===15?'<div class="history"></div>':''}
    <div class="lab-bottom"><button class="hold">保存当前值作对照</button><button class="reset">重置实验</button></div>
    <div class="assumption">${model.rule}</div>`;
  const $=s=>bench.querySelector(s), inputs=[...bench.querySelectorAll('.knobs select,.knobs input')];
  const desc=()=>model.fields.map((f,i)=>f.values?f.values[inputs[i].value]:inputs[i].value+' '+f.unit);
  let frozen=null, last, scene=null, state;
  function trace(sample){
    const prev=history[history.length-1];
    if(!prev||prev.some((v,i)=>v!==sample[i]))history.push(sample);
    if(history.length>7)history.shift();
    const labels=history.map(([v],i)=>tx(120+i*56,20,v,muted,14)).join('');
    const tracks=[1,2].map((k,i)=>{
      const y=63+i*52;
      let count=0;
      const points=history.map((row,j)=>{
        if(j&&row[k]!==history[j-1][k])count++;
        const x=120+j*56,top=y-(row[k]?22:0);
        return (j?path(`M${x-56} ${y-(history[j-1][k]?22:0)}H${x-28}V${top}H${x}`,accent,2):'')+dot(x,top,4);
      }).join('');
      return tx(45,y-14,i?'双门槛':'单门槛',ink,14)+tx(45,y+4,count+' 次切换',muted,12)+
        path(`M99 ${y}H484M99 ${y-22}H484`,muted,.7,dash)+points;
    }).join('');
    $('.history').innerHTML='<div class="history-key">最近的输入（mm） · 高位为靠近，低位为待机</div><svg viewBox="0 0 510 132" aria-label="单门槛与双门槛的输出记录">'+labels+tracks+'</svg>';
  }
  const update=()=>{
    const labels=desc(),values=inputs.map(i=>+i.value);
    inputs.forEach((el,i)=>{
      const output=el.parentNode.querySelector('output');
      if(output){output.textContent=labels[i];el.setAttribute('aria-valuetext',labels[i])}
    });
    if(n===9) inputs[1].parentElement.hidden=!!values[0];
    const m=model.draw(values);last={metrics:m.metrics,labels:n===9&&values[0]?[labels[0],labels[2]]:labels};
    if(m.sample)trace(m.sample);
    state=m.scene;
    if(scene)scene.update(state);
    $('.plot').innerHTML=m.pic;
    $('.plot').setAttribute('aria-label',m.text);
    const result=data=>`<div class="result-grid">${data.metrics.map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
    $('.measurements').innerHTML=(frozen?'<small>保存值 · '+frozen.labels.join(' / ')+'</small>'+result(frozen)+'<small>当前值 · '+last.labels.join(' / ')+'</small>':'')+result(last);
    $('.interpret').textContent=m.text;
  };
  inputs.forEach(input=>input.addEventListener('input',update));
  bench.querySelectorAll('.samples button').forEach(b=>b.onclick=()=>{
    inputs[0].value=b.textContent;inputs[1].value=0;update();
  });
  $('.hold').onclick=()=>{
    frozen=frozen?null:last;
    $('.hold').textContent=frozen?'取消对照':'保存当前值作对照';update();
  };
  $('.reset').onclick=()=>{
    frozen=null;nearby=false;history.length=0;$('.hold').textContent='保存当前值作对照';
    inputs.forEach((input,i)=>input.value=model.fields[i].init);
    scene?.camera('home');update();
  };
  update();
  if(is3D&&window.hardwareView){
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      observer.disconnect();
      try {
        const view=window.hardwareView($('.viewport'),n);
        if(!view)return;
        scene=view;$('.scene').hidden=false;
        scene.update(state);$('.plot').setAttribute('hidden','');
        bench.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>scene.camera(b.dataset.camera));
        $('.flat').onclick=()=>{
          const show=$('.plot').toggleAttribute('hidden');
          $('.viewport').hidden=!show;
          $('.flat').textContent=show?'平面图':'三维图';
          bench.querySelectorAll('[data-camera],.scene-tools span').forEach(el=>el.hidden=!show);
        };
        $('canvas').addEventListener('webglcontextlost',()=>{$('.plot').removeAttribute('hidden');$('.scene').hidden=true;scene=null});
      } catch(error) {
        console.warn('3D 视图不可用，改用平面图。',error);
        $('.scene').hidden=true;$('.plot').removeAttribute('hidden');scene=null;
      }
    },{rootMargin:'360px'});
    observer.observe(section);
  }
})();
