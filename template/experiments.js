(() => {
  const journey = document.getElementById('charge-journey');
  if (journey) {
    const stages = ['完整回路','剥开铜线','进入晶格','一个电子'];
    const q = selector=>journey.querySelector(selector);
    journey.innerHTML = `
      <div class="sim-head"><small>LAB 01</small><h3>一根铜线，放大三次</h3></div>
      <div class="views">${stages.map((name,i)=>`<button data-stage="${i}">${name}</button>`).join('')}</div>
      <div class="scope" role="group"><div class="space"></div><div class="scheme"></div></div>
      <div class="charge-reading" aria-live="polite"></div>
      <div class="lab-actions"><button class="power"></button><button class="flow"></button>
        <button class="pause"></button><button class="flat"></button><button class="restart">重置</button></div>
      <p class="outcome"></p><small class="helper"></small>`;
    let model;
    try {model=window.copperModel(q('.space'));} catch {q('.space').replaceChildren();}
    let on=false,current=false,paused=false,stage=0,flat=!model;
    const reduced=()=>document.documentElement.classList.contains('no-anim');
    function diagram(){
      const arrow=on?`<path d="M244 160h104l-14 -10m14 10 -14 10" stroke="${current?'#ffc176':'#60dbff'}" stroke-width="4" fill="none" transform="${current?'':'translate(592 0) scale(-1 1)'}"/>`:'';
      const figures=[
        `<path d="M75 130V63H142M219 63H512V248H75V182" stroke="#df9969" fill="none" stroke-width="7" />
        <path d="M142 63L219 ${on?63:27}" stroke="#ffd77b" stroke-width="8"/>
        <rect x="342" y="48" width="98" height="30" rx="14" fill="#e9c593"/>
        <circle cx="512" cy="153" r="30" fill="${on?'#ff5442':'#793434'}"/>
        <path d="M40 130H110M53 182H97" stroke="white" stroke-width="6"/>
        <text x="156" y="107">开关</text><text x="390" y="38">220 Ω</text>
        <text x="550" y="217">LED</text><text x="74" y="164">3.3 V</text>
        <text x="29" y="106">+</text><text x="29" y="210">−</text>${arrow}`,
        `<path d="M0 107H600" stroke="#d38956" stroke-width="50"/><path d="M0 107H188M412 107H600" stroke="#2378a8" stroke-width="88"/><text x="300" y="60">铜芯</text><text x="118" y="207">绝缘外皮</text>${arrow}`,
        Array.from({length:18},(_,i)=>{
          const x=56+96*(i%6),y=53+90*Math.floor(i/6);
          return `<circle cx="${x}" cy="${y}" r="19" fill="#bc6c32"/><text x="${x}" y="${y+8}">+</text>
          <circle cx="${x+38}" cy="${y-12}" r="12" fill="#057e9b"/><text x="${x+38}" y="${y-6}">−</text>`;
        }).join('')+`<g transform="translate(0,123)">${arrow}</g>`,
        '<circle cx="300" cy="112" r="53" fill="#057e9b"/><text x="300" y="129" font-size="55">−</text><text x="300" y="220">一个电子带 −1.602 × 10⁻¹⁹ C 的电荷</text>'
      ];
      return `<svg viewBox="0 0 600 312" text-anchor="middle" fill="white" font-size="23">${figures[stage]}</svg>`;
    }
    function update(reset=false) {
      const stopped=paused||reduced();
      q('.power').textContent=on?'断开开关':'合上开关';
      q('.flow').textContent=current?'看电子漂移':'看约定电流';
      q('.flow').disabled=!on;
      q('.pause').textContent=paused?'继续运动':'暂停运动';
      q('.pause').hidden=flat||reduced();
      q('.flat').textContent=flat?'回到三维':'看平面图';
      q('.flat').hidden=!model;
      q('.scheme').innerHTML=diagram();q('.scheme').hidden=!flat;
      q('.space').hidden=flat;
      const dir=current?'约定电流 →':'← 电子漂移';
      const status=on?'闭合 · 灯亮 · 约 5.9 mA':'断开 · 灯灭 · 0 mA';
      q('.charge-reading').innerHTML=`<strong>${status}</strong><span>${on?dir:'没有持续电流'}</span>`;
      const explain=[
        on?'沿上方的铜线看。切换箭头，比较两种方向。这里把红灯压降近似取作 2.0 V，剩下 1.3 V 加在 220 Ω 上。':'先沿着铜线走一圈，找到左上方的缺口。合上开关后回路才通。接下来点「剥开铜线」，看看上面那段线里原本就有什么。',
        '蓝色绝缘层包着多股铜丝。盯住正中间那一小段，再点「进入晶格」。所有视图共用同一个开关，试着断开再合上。',
        '橙色的正离子大致留在原位，蓝色的传导电子一直在动。'+(on?'看一群蓝点的平均趋势，整体向左漂移。切换到约定电流后，箭头向右，电子的运动不变。':'这时也有电子向左和向右穿过截面，长时间平均，净电流为零。'),
        '蓝球和减号只用来标记一个电子及其负电荷。它没有图中这层蓝色外壳。换开关状态，一颗电子的电荷量也不会变。'+(on?'箭头仍代表上方铜线中一群电子的平均漂移或约定电流。':'')
      ];
      q('.outcome').textContent=explain[stage];
      q('.scope').setAttribute('aria-label',stages[stage]+'。'+status+'。'+explain[stage]);
      q('.helper').textContent=(flat?'当前为平面示意。':'拖动模型可转动视角。')+(reduced()?'全书动效已关闭。':'')+'这里用理想的 3.3 V 电源，粒子间距、速度和放大倍数均为示意。亮点表示方向，不追踪单个电子穿过整个电路。';
      journey.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.stage)===stage));
      model?.({stage,on,current,paused:stopped||flat,reset});
    }
    journey.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{stage=Number(b.dataset.stage);update()});
    q('.power').onclick=()=>{on=!on;update()};
    q('.flow').onclick=()=>{current=!current;update()};
    q('.pause').onclick=()=>{paused=!paused;update()};
    q('.flat').onclick=()=>{flat=!flat;update()};
    q('.restart').onclick=()=>{stage=0;on=current=paused=false;flat=!model;update(true)};
    new MutationObserver(()=>update()).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    update();
  }

  const tracker=document.getElementById('tracker-lab');
  if (!tracker) return;
  // Both replays are produced at build time by the book's actual Fence class.
  const routes=/*__TRACKER__*/[];
  const breaks=[0,5,10,15,20,25,56,60,65];
  tracker.innerHTML=`<div class="sim-head"><small>LAB 11</small><h3>哪一秒该告警？</h3></div>
    <div class="views"><button>原路线 · 112 m</button><button>改第 4 个点 · 105 m</button></div>
    <div class="route">
      <svg viewBox="-135 -128 294 266" role="img" aria-label="以家为圆心，向东为右。实线为 100 米围栏，虚线为 90 米回家线。">
        <circle r="100" fill="var(--soft)" stroke="var(--accent)"/>
        <circle r="90" stroke="var(--accent)" stroke-dasharray="3 3" fill="var(--page)"/>
        <path d="M-116 0h252m-136 -110v220" stroke="var(--rule-strong)"/>
        <path d="M-8 1l8 -8 8 8v9H-8Z" fill="var(--accent)"/>
        <g fill="currentColor" font-size="12" text-anchor="middle"><text y="26">家</text>
        <text y="-109">围栏 100 m</text><text y="80">回家线 90 m</text><text x="144" y="4">东</text></g>
        <g class="position"><circle fill="currentColor" fill-opacity=".17" stroke="currentColor"/><circle r="3.1" fill="currentColor"/></g>
      </svg>
      <div class="telemetry" aria-live="polite"></div>
    </div>
    <label class="timeline"><output></output><input aria-label="采样时间（秒）" type="range" min="0" max="65" value="10"></label>
    <div class="lab-actions"><button class="previous">上一步</button><button class="next">下一步</button><button class="auto">播放</button><button class="restart">从头看</button></div>
    <p class="outcome"></p><small class="helper">模拟坐标 · 以 5 倍速回放，始终静音。小圆是估计误差范围，虚线轮廓表示旧位置。试试两条路线在第 20 秒的差别。</small>`;
  const $=s=>tracker.querySelector(s);
  let route=0,t=10,timer;
  function draw(){
    const [x,acc,age,zone,quality,link,pending,event]=routes[route][t];
    const stale=quality==='STALE',alarm=zone==='OUT';
    $('.position').setAttribute('transform','translate('+x+',0)');
    $('.position').style.color=alarm?'var(--warn)':'var(--accent)';
    $('.position circle').setAttribute('r',acc);
    $('.position circle').setAttribute('stroke-dasharray',stale?'2 2':'none');
    $('.telemetry').innerHTML=`<strong>${alarm?'告警中':'上次确认在家'} · ${zone}</strong>
      <span>${stale?'上次可信位置':'离家距离'}　${x} ± ${acc} m</span>
      <span>距采样　${age} 秒</span><span>定位　${quality}　通信　${link}</span>
      <span>待确认　${pending} / 2　事件　${event}</span>`;
    $('output').textContent=t+' 秒';$('input').value=t;
    const answer=stale?(link==='SILENT'?'超过 30 秒没有新包，旧位置过期。':'收到消息了，但没有有效定位。上一个可信点仍已过期。')+(alarm?'保留上次告警。':'不能确认当前位置。'):
      event==='CLEAR'?'80 + 5 = 85 m，小于 90 m。确认回家，解除告警。':
      event==='ALERT'?'120 − 5 = 115 m。连续两次明确在外，发一次告警。':
      age>0?'暂时没有新数据，保留上次判断。拖到下一次采样，看看事件有没有重复触发。':
      x+acc<90?`${x} + ${acc} < 90 m，按本例的判断规则，可以确认在家。`:
      pending?`${x} − ${acc} > 100 m。只有一次明确越界，等下一次确认。`:
      `${x} − ${acc} = ${x-acc} m，不能确认越界。${x} + ${acc} ≥ 90 m，也不能宣布回家。保留上次确认状态。`;
    $('.outcome').textContent=answer;
    tracker.querySelectorAll('.views button').forEach((b,i)=>b.setAttribute('aria-pressed',i===route));
    $('.previous').disabled=t===0;$('.next').disabled=t===65;
  }
  function stop(){clearInterval(timer);timer=null;$('.auto').textContent='播放'}
  function jump(s){stop();t=s;draw()}
  tracker.querySelectorAll('.views button').forEach((b,i)=>b.onclick=()=>{route=i;jump(t)});
  $('input').oninput=e=>jump(Number(e.target.value));
  $('.previous').onclick=()=>jump(breaks.filter(k=>k<t).pop()??0);
  $('.next').onclick=()=>jump(breaks.find(k=>k>t)??65);
  $('.restart').onclick=()=>jump(0);
  $('.auto').onclick=()=>{
    if(timer)return stop();
    if(t===65)jump(0);
    $('.auto').textContent='暂停';
    timer=setInterval(()=>{t++;draw();if(t===65)stop()},200);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  draw();
})();
