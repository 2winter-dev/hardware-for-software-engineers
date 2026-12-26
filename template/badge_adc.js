(() => {
  const root = document.getElementById('badge-adc');
  if (!root) return;

  // FoloToy AI Passport, bsp_pins.h. Resistances in kΩ, thresholds in mV.
  const keys = [
    {label:'松开', r:null, min:1900},
    {label:'上', r:0, min:0},
    {label:'下', r:1, min:150},
    {label:'确定', r:2.2, min:447}
  ];
  const windows = keys.slice().sort((a, b) => a.min - b.min);
  const q = selector => root.querySelector(selector);
  root.innerHTML = `
    <figure>
      <div class="adc-keys" role="group" aria-label="选择按键，恢复标称电压">
        ${keys.map(({label}, i) => `<button type="button" data-key="${i}">${label}</button>`).join('')}
      </div>
      <div class="adc-panel">
        <svg viewBox="0 0 260 188" role="img"></svg>
        <div>
          <div class="adc-nominal" aria-live="polite"></div>
          <label for="adc-mv">假设 GPIO0 读到 <b></b></label>
          <input id="adc-mv" type="range" min="0" max="3300" step="1">
          <output for="adc-mv"></output>
          <div class="adc-test">试试分界点 <button type="button" data-mv="446">446 mV</button>
            <button type="button" data-mv="447">447 mV</button></div>
        </div>
      </div>
      <figcaption>拖动滑块只改变模拟读数，点按键回到标称值。这里只看 window_of() 选中了哪一档。真机会等读数稳定后再认键。</figcaption>
    </figure>`;

  function branch({label, r}, i, selected) {
    const closed = i + 1 === selected;
    return `<g transform="translate(${32 + i * 87} 0)" color="${closed ? 'var(--accent)' : 'var(--muted)'}">
      <g fill="none" stroke="currentColor" stroke-width="${closed ? 3 : 1.6}">
        <path d="M0 55V69L${closed ? 0 : -14} 91M0 91V108M0 134V147"/>
        <circle cx="0" cy="69" r="2"/><circle cx="0" cy="91" r="2"/>
        ${r ? '<rect x="-6" y="108" width="12" height="26"/>' : '<path d="M0 108V134"/>'}
      </g>
      <g fill="currentColor" font-weight="${closed ? 700 : 400}">
        <text x="11" y="85">${label}</text><text x="12" y="126">${r ? r + ' kΩ' : '0 Ω'}</text>
      </g>
    </g>`;
  }

  const slider = q('input');
  function read(mv) {
    const i = windows.findIndex((_, index) => index === windows.length - 1 || mv < windows[index + 1].min);
    const {label, min} = windows[i];
    const range = i === windows.length - 1 ? '≥ ' + min : min + ' ≤ 读数 < ' + windows[i + 1].min;
    slider.value = mv;
    slider.setAttribute('aria-valuetext', mv + ' mV');
    q('label b').textContent = mv + ' mV';
    q('output').textContent = `候选「${label}」 · ${range} mV`;
  }

  function select(index) {
    const {label, r} = keys[index];
    root.querySelectorAll('[data-key]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.key) === index));
    const mv = r === null ? 3300 : Math.round(3300 * r / (10 + r));
    const svg = q('svg');
    svg.setAttribute('aria-label', '3.3 V 经 10 kΩ 上拉到 GPIO0。' +
      (index ? `按下「${label}」，GPIO0 经 ${r} kΩ 接地。` : '三个开关都断开。'));
    svg.innerHTML = `
      <g stroke="var(--ink-soft)" stroke-width="1.8" fill="none">
        <path d="M47 33H59M92 33H145M119 33V55M32 55H206M32 147H206M119 147V160M104 160H134M109 165H129M114 170H124"/>
        <rect x="59" y="27" width="33" height="12"/>
      </g>
      <circle cx="119" cy="33" r="4" fill="var(--accent)"/>
      <text x="5" y="38">3.3 V</text><text x="55" y="19">10 kΩ</text>
      <text x="151" y="38" fill="var(--accent)" font-weight="700">GPIO0</text><text x="142" y="168">GND</text>
      ${keys.slice(1).map((key, i) => branch(key, i, index)).join('')}`;
    q('.adc-nominal').textContent = r === null ? '三个键都松开，上拉到 3.3 V。' :
      `3.3 V × ${r} / (10 + ${r}) ${r === 2.2 ? '≈' : '='} ${mv} mV`;
    read(mv);
  }

  root.querySelectorAll('[data-key]').forEach(b => b.onclick = () => select(Number(b.dataset.key)));
  root.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => read(Number(b.dataset.mv)));
  slider.oninput = () => read(slider.valueAsNumber);
  select(2);
})();
