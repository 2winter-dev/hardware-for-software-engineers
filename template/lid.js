// Side view. The lid pivots around the left hinge. The button follows its underside.
(() => {
  const figure = document.getElementById('lid-demo');
  const slider = figure.querySelector('input');
  const lid = figure.querySelector('#lid-handle');
  const state = figure.querySelector('output');
  const hingeX = 74, pinX = 350, travel = 33, maxAngle = 18;
  function draw() {
    const angle = slider.valueAsNumber * maxAngle / 100;
    const gap = (pinX - hingeX) * Math.tan(angle * Math.PI / 180);
    const depression = Math.max(0, travel - gap);
    const on = depression < 18;
    lid.setAttribute('transform', 'rotate(' + (-angle) + ' 74 132)');
    figure.querySelector('#lid-pin').setAttribute('transform', 'translate(0 '+depression+')');
    figure.querySelector('#lid-shine').style.opacity = on ? 1 : 0;
    figure.querySelector('#lid-bulb').setAttribute('fill', on ? '#ffda62' : '#bdcbd2');
    const light = on ? '灯亮着' : '灯灭了';
    const contact = !depression ? '按钮弹起' : on ? '刚碰到按钮' : '按钮按下';
    const reading = contact + '，' + light;
    if (state.value !== reading) state.value = reading;
    slider.setAttribute('aria-valuetext', (angle ? '打开 '+slider.value+'%' : '已合上') + '，' +
      reading);
  }
  slider.oninput = draw;
  // Let readers drag the lid itself. Use the SVG's coordinates even after resizing.
  function pointerAngle(e) {
    const {x, y} = new DOMPoint(e.clientX, e.clientY)
      .matrixTransform(lid.ownerSVGElement.getScreenCTM().inverse());
    return Math.atan2(132 - y, Math.max(1, x - hingeX)) * 180 / Math.PI;
  }
  let drag = null;
  lid.onpointerdown = e => {
    if (drag || e.button !== 0) return;
    lid.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, angle:slider.valueAsNumber * maxAngle / 100 - pointerAngle(e), moved:false};
  };
  lid.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(drag.x - e.clientX, drag.y - e.clientY) < 3) return;
    drag.moved = true;
    slider.value = (pointerAngle(e) + drag.angle) * 100 / maxAngle;
    draw();
  };
  lid.onpointerup = e => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved) slider.value = slider.valueAsNumber > 50 ? 0 : 100;
    drag = null;
    draw();
  };
  lid.onlostpointercapture = () => { drag = null; };
  figure.querySelector('#lid-controls').hidden = false;
  draw();
})();
