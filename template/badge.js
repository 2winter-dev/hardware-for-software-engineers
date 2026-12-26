/* The same 160 × 128 pixels feed the preview and both files on the board. */
(() => {
  const lab = document.getElementById('badge-lab');
  if (!lab) return;
  const files = /*__BADGE_FILES__*/{};
  const $ = s => lab.querySelector(s);
  const pages = [
    {key:'A', name:'姓名', file:'name.bmp', title:'小白', line:'比熊工坊'},
    {key:'B', name:'项目', file:'project.bmp', title:'宠物定位器', line:'来聊聊电子围栏'}
  ];
  const themes = [['海蓝','#1556ba'],['松绿','#08634f'],['莓红','#a72a4b']];
  lab.innerHTML = `
    <div class="sim-head"><small>LAB 12</small><h3>我的第一枚电子会牌</h3></div>
    <div class="badge-desk">
      <div class="badge-visual">
        <div class="badge-board">
          <svg viewBox="0 0 480 300" aria-hidden="true">
            <rect x="1" y="1" width="478" height="298" rx="17" fill="#153e78" stroke="#092645" stroke-width="2"/>
            <g stroke="#5383ac" stroke-width="1.5" fill="none">
              <path d="M12 145V91L53 50V17H148L159 28H177M24 152V99L57 66H79L137 124M74 29V47L137 110M94 25V42L137 85M364 125V75L396 43V28H448M374 127V88L413 49H449V115M363 132V187H410L466 131V34M366 194H416L470 140M387 153H403L454 102M345 240H374L393 221H451M333 243V259L359 284H385"/>
              <path d="M58 172V195L123 260H352L406 206H452M49 172V198L137 286H403L426 263V211M38 173V200L129 291H408L435 264V215M83 145V183L151 251H329"/>
            </g>
            <g fill="#101d30" stroke="#f3d59c" stroke-width="3">
              <circle cx="24" cy="24" r="10"/><circle cx="456" cy="24" r="10"/>
              <circle cx="24" cy="276" r="10"/><circle cx="456" cy="276" r="10"/>
            </g>
            <g fill="#dde9ef" stroke="#788ba3" stroke-width="2">
              <rect x="213" y="0" width="54" height="13" rx="2"/>
              <rect x="62" y="13" width="26" height="26" rx="4"/><rect x="392" y="13" width="26" height="26" rx="4"/>
            </g>
            <circle cx="75" cy="26" r="9" fill="#fff9ed"/><circle cx="405" cy="26" r="9" fill="#fff9ed"/>
            <path d="M42 119H18V92H42V67H70V92H94V119H70V144H42Z" fill="#081c38" stroke="#7292b6" stroke-width="2" transform="translate(1 21)"/>
            <circle cx="57" cy="126" r="10" fill="#1c3452"/>
            <g fill="#d6e7fe" font-size="11" font-family="monospace" text-anchor="middle">
              <text x="75" y="55">SELECT</text><text x="405" y="55">START</text>
              <text x="240" y="33" letter-spacing="3">BICHON WORKS</text><text x="409" y="245">160 × 128</text>
            </g>
            <g fill="#fff8dd" stroke="#b4c4db" stroke-width="3">
              ${[148,194,240,286,332].map(x=>`<rect x="${x-9}" y="260" width="18" height="18" rx="3"/>`).join('')}
            </g>
            <path d="M32 196L94 258M56 194L99 237" stroke="#e8efff" stroke-width="11"/>
          </svg>
          <canvas width="160" height="128" role="img"></canvas>
          ${pages.map(p=>`<button type="button" data-press="${p.key}" aria-label="模拟按下 ${p.key} 键，显示${p.name}页">${p.key}</button>`).join('')}
        </div>
        <div class="badge-log" aria-live="polite"><samp></samp><span></span></div>
      </div>
      <div class="badge-fill">
        <div class="badge-keys" role="group" aria-label="选择要编辑的页面">
          ${pages.map(p=>`<button type="button" data-page="${p.key}">${p.key} · ${p.name}页</button>`).join('')}
        </div>
        <label><span id="badge-top"></span><input autocomplete="off" maxlength="16"></label>
        <label><span id="badge-line"></span><input autocomplete="off" maxlength="24"></label>
        <div class="badge-tone" role="group" aria-label="两页共用的配色">
          ${themes.map(([name,color],i)=>`<button type="button" data-tone="${i}" style="--paint:${color}">${name}</button>`).join('')}
        </div>
      </div>
    </div>
    <div class="badge-actions"><button type="button" class="next">下载会牌 ZIP</button>
      <button type="button" class="badge-clear">恢复示例</button>
      <small role="status"></small></div>
    <small class="helper">两张 BMP 和 code.py 一起打包。文字只在本页处理，刷新前记得下载。</small>`;

  const screen = $('canvas');
  const ctx = screen.getContext('2d', {willReadFrequently:true});
  const inputs = [...lab.querySelectorAll('input')];
  const data = pages.map(p=>[p.title,p.line]);
  let selected = 0, tone = 0;

  // A small, original bichon drawing. Rasterize it with the user's system fonts.
  function puppy() {
    const ink = '#302944';
    const oval = (x,y,w,h,c) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,2*Math.PI); ctx.fill();
    };
    ctx.fillStyle='#ffba4e';
    ctx.beginPath();ctx.moveTo(65,40);ctx.lineTo(95,40);ctx.lineTo(80,53);ctx.fill();
    for (const [pad, color] of [[1.6,ink],[0,'#fffdf4']]) {
      for (const [x,y,r] of [[62,29,8],[63,21,7],[70,15,8],[80,13,9],[90,15,8],[97,21,7],
        [98,29,8],[93,36,8],[85,39,8],[75,39,8],[67,36,8],[80,27,16]]) {
        oval(x,y,r+pad,r+pad,color);
      }
    }
    oval(63,31,4,6,'#f4dfbd'); oval(97,31,4,6,'#f4dfbd');
    for (const x of [71,89]) {
      oval(x,25,2.5,3,ink); oval(x,24,0.9,0.9,'white');
      oval(x,32,3,1.7,'#ffa8a3');
    }
    oval(80,36,3,3.7,'#f67570');oval(80,30,3.6,2.5,ink);
    ctx.beginPath();ctx.strokeStyle=ink;ctx.lineWidth=1.5;
    ctx.moveTo(74,33);ctx.quadraticCurveTo(77,37,80,32);ctx.quadraticCurveTo(83,37,86,33);ctx.stroke();
  }

  function draw(index) {
    const bg = themes[tone][1];
    ctx.fillStyle=bg;ctx.fillRect(0,0,160,128);
    ctx.fillStyle='#fff9e9';ctx.fillRect(0,55,160,46);
    ctx.fillStyle='#ffdb74';
    for(const [x,y,s] of [[23,31,4],[42,15,2],[119,35,2],[137,18,4]]){
      ctx.fillRect(x-s,y-1,2*s+2,2);ctx.fillRect(x-1,y-s,2,2*s+2);
    }
    ctx.textBaseline='middle';ctx.textAlign='center';
    if (!index) puppy();
    else {
      ctx.fillStyle='#ffcc60';ctx.fillRect(64,11,32,32);
      for(let i=0;i<4;i++){
        const offset=15+i*8;
        ctx.fillRect(59,offset-1,42,3);ctx.fillRect(offset+52,6,3,42);
      }
      ctx.fillStyle='#143057';ctx.fillRect(66,13,28,28);
      ctx.fillStyle='#fff6e1';ctx.font='bold 13px monospace';ctx.fillText('</>',80,27);
    }
    let fits = true;
    data[index].forEach((text,line)=>{
      let size = line ? 16 : 34;
      do {
        ctx.font = `bold ${size}px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif`;
        if(ctx.measureText(text.trim()).width<=148)break;
      } while(--size>=12);
      if (size<12 || !text.trim()) fits=false;
      ctx.fillStyle=line?'#fffdf4':'#162a47';ctx.fillText(text.trim(),80,line?115:79,148);
    });
    return {fits, pixels:ctx.getImageData(0,0,160,128).data};
  }

  function render() {
    const other = draw(1-selected);
    const current = draw(selected);
    screen.setAttribute('aria-label',pages[selected].name+'页，'+data[selected].join('，'));
    const invalid = !current.fits ? selected : !other.fits ? 1-selected : -1;
    $('.next').disabled = invalid !== -1;
    $('.badge-actions small').textContent = invalid === -1 ? '' : pages[invalid].name+'页有空行或字太多，请每行填几个字。';
    lab.querySelectorAll('[data-tone]').forEach((b,i)=>b.setAttribute('aria-pressed',tone===i));
    return selected ? [other.pixels,current.pixels] : [current.pixels,other.pixels];
  }

  function press(index, startup=false) {
    const changed = selected!==index || startup;
    selected = index;
    $('#badge-top').textContent=index?'项目名称':'昵称';
    $('#badge-line').textContent=index?'邀请语':'团队或身份';
    inputs.forEach((input,i)=>input.value=data[index][i]);
    lab.querySelectorAll('[data-page],[data-press]').forEach(b=>
      b.setAttribute('aria-pressed',(b.dataset.page||b.dataset.press)===pages[index].key));
    $('.badge-log samp').textContent='PAGE /'+pages[index].file;
    $('.badge-log span').textContent= startup?'模拟开机' : changed?'模拟换页':'仍在本页，没有新日志';
    render();
  }

  inputs.forEach((input,i)=>input.oninput=()=>{data[selected][i]=input.value;render()});
  lab.querySelectorAll('[data-page],[data-press]').forEach(b=>
    b.onclick=()=>press((b.dataset.page||b.dataset.press)==='A'?0:1));
  lab.querySelectorAll('[data-tone]').forEach((b,i)=>b.onclick=()=>{tone=i;render()});
  $('.badge-clear').onclick=()=>{
    pages.forEach((p,i)=>data[i]=[p.title,p.line]);tone=0;press(0,true);
  };
  $('.next').onclick=()=>{
    const [name,project] = render();
    if ($('.next').disabled) return;
    const link = document.createElement('a');
    link.download = 'bichon-badge.zip';
    link.href = URL.createObjectURL(badgeArchive(name,project,files));
    lab.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    $('.badge-actions small').textContent='请解压后先打开两张图片，核对文字。';
  };
  press(0,true);
})();
