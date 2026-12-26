// Passive DC breadboard model. SI units, branch signs from contact a to b.
// All values are teaching assumptions, not a fit or a guarantee for a real part.
// Source law I = min(limit, (volts - V) / 0.15). Device models are monotone,
// so first find the load line in CV and solve again in CC only when required.
const SOURCE_R = 0.15;
const LEAK = 1e-9; // S. Parallel 1 GΩ path keeps a blocked junction finite.
const RAILS = ['P', 'N'];
for (let col = 1; col <= 17; col++) RAILS.push('T' + col, 'B' + col);

export function net(hole) {
  if (typeof hole !== 'string' || !/^[a-jpn](?:[1-9]|1[0-7])$/i.test(hole)) return null;
  const row = hole[0].toLowerCase();
  return row === 'p' || row === 'n' ? row.toUpperCase() : (row <= 'e' ? 'T' : 'B') + hole.slice(1);
}

function between(x, lo, hi) {
  return Number.isFinite(x) && x >= lo && x <= hi;
}

function device(part) {
  const {id, kind, value, watts, closed} = part;
  const a = net(part.a), b = net(part.b);
  if (!a || !b) throw Error('孔位无效，请用 a1 到 j17，或电源轨 p1 到 p17、n1 到 n17。');
  if (typeof id !== 'string' || !id.trim()) throw Error('每个元件都要有独立的编号。');
  const e = {id, kind, a, b, part};
  switch (kind) {
    case 'resistor':
      if (!between(value, 1, 1e7)) throw Error(id + ' 的电阻值应在 1 Ω 至 10 MΩ 之间。');
      if (watts != null && !(Number.isFinite(watts) && watts > 0)) throw Error(id + ' 的额定功率必须为正数。');
      return {...e, g: 1 / value, watts: watts ?? 0.25};
    case 'wire': return {...e, g: 1 / 0.05, link: true};
    case 'switch':
      if (typeof closed !== 'boolean') throw Error(id + ' 需要明确的开关状态。');
      return {...e, g: closed ? 1 / 0.05 : 0, link: closed};
    case 'voltmeter': return {...e, g: 1 / 1e7};
    case 'ammeter': return {...e, g: 1 / 0.2, link: true};
    case 'led':
    case 'green': return {...e, g: LEAK, knee: kind === 'led' ? 1.8 : 2.7, slope: 1 / 20, light: true};
    case 'diode': return {...e, g: LEAK, knee: 0.6, slope: 1 / 2};
    case 'zener': return {...e, g: LEAK, knee: 0.6, slope: 1 / 2, reverse: 5, watts: 0.5};
    default: throw Error(id + ' 的类型没有直流模型。');
  }
}

// Reachability uses finite conductive edges only. Never connect islands to an
// invented ground resistor. An open switch between referenced nodes can still
// carry a voltage; the unknown net potentials of isolated islands remain null.
function reachable(start, edges) {
  const seen = new Set(start);
  for (const u of seen) {
    for (const {a, b} of edges) {
      if (a === u) seen.add(b);
      else if (b === u) seen.add(a);
    }
  }
  return seen;
}

// Find a witness for a shunt without implicating unrelated instruments on
// the same rail. Links are actual wires, closed switches or ammeter shunts.
function path(start, end, links) {
  const paths = new Map([[start, []]]);
  for (const [u, route] of paths) {
    for (const e of links) {
      const next = e.a === u ? e.b : e.b === u ? e.a : null;
      if (!next || paths.has(next)) continue;
      if (next === end) return [...route,e];
      paths.set(next,[...route,e]);
    }
  }
  return [];
}

function current(e, v) {
  let i = e.g * v;
  if (v > e.knee) i += (v - e.knee) * e.slope;
  if (v < -e.reverse) i += (v + e.reverse) / 5;
  return i;
}

function slope(e, v) {
  return e.g + (v > e.knee ? e.slope : 0) + (v < -e.reverse ? 1 / 5 : 0);
}

// Eliminate each node via a star-mesh transform on the positive conductances
// of the tangent circuit. Ground is index n-1. Updating pair conductances
// additively avoids subtracting ~20 S to recover a residual ~1 nS diagonal.
function reduce(g, rhs) {
  const n = rhs.length;
  for (let k = 0; k < n - 1; k++) {
    let sum = 0;
    for (let j = k + 1; j < n; j++) sum += g[k][j];
    if (!(sum > 0)) throw Error('部分节点缺少直流参考，无法计算。');
    rhs[k] /= sum;
    for (let i = k + 1; i < n; i++) {
      if (!g[k][i]) continue;
      rhs[i] += g[k][i] * rhs[k];
      g[k][i] /= sum;
      for (let j = i + 1; j < n; j++) g[i][j] += g[k][i] * g[k][j];
    }
  }
  rhs[n - 1] = 0;
  for (let i = n - 2; i >= 0; i--) {
    for (let j = i + 1; j < n; j++) rhs[i] += g[i][j] * rhs[j];
  }
  return rhs;
}

// Newton steps with an exact line search in the convex circuit energy. A
// diode changing conduction state can otherwise send a full step back and
// forth across a knee. Each derivative evaluation uses the real I(V) curve.
function operatingPoint(edges, n, volts, cc, guess) {
  const x = guess ? guess.slice() : new Float64Array(n);
  const supply = v => cc ?? (volts - v) / SOURCE_R;
  for (let step = 0; step < 100; step++) {
    const rhs = new Float64Array(n);
    const g = Array.from({length: n}, () => new Float64Array(n));
    rhs[0] = supply(x[0]);
    if (cc == null) g[0][n - 1] = 1 / SOURCE_R;
    for (const e of edges) {
      const {u, w} = e, v = x[u] - x[w], i = current(e, v);
      rhs[u] -= i;
      rhs[w] += i;
      g[Math.min(u, w)][Math.max(u, w)] += slope(e, v);
    }
    const d = reduce(g, rhs);
    if (d.every(v => Math.abs(v) <= 1e-12)) return x;
    function derivative(t) {
      let sum = -supply(x[0] + t * d[0]) * d[0];
      for (const e of edges) {
        const dv = d[e.u] - d[e.w];
        sum += current(e, x[e.u] - x[e.w] + t * dv) * dv;
      }
      return sum;
    }
    let t = 1;
    if (derivative(1) > 0) {
      let lo = 0, hi = 1;
      for (let j = 0; j < 56; j++) {
        const mid = (lo + hi) / 2;
        if (derivative(mid) > 0) hi = mid;
        else lo = mid;
      }
      t = (lo + hi) / 2;
    }
    for (let j = 0; j < n; j++) x[j] += t * d[j];
  }
  throw Error('直流工作点未收敛，请简化电路。当前没有可信读数。');
}

// Follow the solved currents to discard dead ends and reverse-biased branches.
function conductingRoutes(edges, branches, positive, negative) {
  const directed = edges.filter(e => Math.abs(branches[e.id].i) > 1e-12)
    .map(e => branches[e.id].i > 0 ? e : {...e, a:e.b, b:e.a});
  function walk(origin, a, b) {
    const seen = new Set([origin]);
    for (const u of seen) for (const e of directed) if (e[a] === u) seen.add(e[b]);
    return seen;
  }
  const down = walk(positive,'a','b'), up = walk(negative,'b','a');
  return directed.filter(e => down.has(e.a) && up.has(e.b));
}

// Collapse wires only for this diagnostic. A meter across a whole series
// string bypasses all its parts. Do not infer this from arbitrary loops that
// go through a power rail, another meter or a branching junction.
function seriesShunt(meter, loads, wires, endpoints) {
  const group = new Map();
  function node(u) {
    if (!group.has(u)) for (const v of reachable([u], wires)) group.set(v, u);
    return group.get(u);
  }
  const a = node(meter.a), b = node(meter.b);
  if (a === b) return;
  const rails = endpoints.map(node), neighbors = new Map();
  for (const e of loads) {
    const x = node(e.a), y = node(e.b);
    if (x === y || e === meter) continue;
    for (const [u,v] of [[x,y],[y,x]]) {
      if (!neighbors.has(u)) neighbors.set(u,[]);
      neighbors.get(u).push({v,e});
    }
  }
  for (const first of neighbors.get(a) || []) {
    const ids = [];
    let step = first;
    while (step && !step.e.link) {
      const {v,e} = step;
      ids.push(e.id);
      if (v === b) return ids;
      const adjacent = neighbors.get(v);
      if (v === a || rails.includes(v) || adjacent.length !== 2) break;
      step = adjacent.find(next => next.e !== e);
    }
  }
}

function inspect(parts, positive, negative, limited, voltage, branches) {
  const issues = [];
  const unreliable = new Set();
  const add = (level, code, ids, message) => issues.push({level, code, ids, message});
  const endpoints = [positive, negative];
  const conductors = parts.filter(e => e.g && e.a !== e.b);
  const links = conductors.filter(e => e.link);
  const wires = links.filter(e => e.kind !== 'ammeter');
  const loads = conductors.filter(e => e.kind !== 'voltmeter');
  const fromP = reachable([positive], links), fromN = reachable([negative], links);
  const grounded = reachable(endpoints, conductors);
  const connected = reachable(endpoints, loads);
  const shorted = fromP.has(negative);
  const shortIds = new Set();
  if (shorted) {
    // Mark low-impedance paths in the direction of current, excluding stubs.
    const route = conductingRoutes(links,branches,positive,negative);
    for (const e of route.length ? route : path(positive,negative,links)) shortIds.add(e.id);
    add('danger','short',[...shortIds],'正负端之间存在低阻直通路径。断电后检查跳线、闭合开关和电流档，别靠调高限流来恢复电压。');
  }
  if (limited) add('warn','limited',[],'电源已进入恒流区，端电压随负载降低。先检查接线，再核对各支路电流。');
  const floating = parts.filter(e => !grounded.has(e.a) || !grounded.has(e.b));
  if (floating.length) add('warn','floating',floating.map(e => e.id),'有引脚所在的网络没有接到任何电源端，无法确定对地电压。');
  if (!reachable([positive], loads).has(negative)) {
    const ends = new Map();
    for (const e of loads) for (const [u,h] of [[e.a,e.part.a],[e.b,e.part.b]]) {
      if (connected.has(u) && !endpoints.includes(u))
        ends.set(u,ends.has(u) ? null : {id:e.id,hole:h});
    }
    const gaps = [...ends.values()].filter(Boolean);
    const off = parts.filter(e => !e.g).map(e => e.id);
    const hint = off.length ? '检查断开的开关。' : gaps.length ?
      '先看只有一只脚接入的孔组，' + gaps.map(g => g.hole).join('、') + '。' :
      '检查接线、列号和中间沟槽。';
    add('info','open',off.length ? off : [...new Set(gaps.map(g=>g.id))],
        '去掉电压表后，负载没有从正端回到负端的通路。' + hint);
  } else if (voltage > 0 && !reachable([positive], loads.filter(e => !e.knee ||
             branches[e.id].v > e.knee || branches[e.id].v < -e.reverse)).has(negative)) {
    add('info','blocked',[],'通路里的二极管没有进入导通区，这个模型中只有漏电和可能的电压表电流。');
  }
  const lamps = parts.filter(e => e.light);
  const unprotected = new Set();
  if (!shorted && loads.some(e=>e.knee)) {
    const bare = loads.filter(e => e.link || (e.knee &&
      (branches[e.id].v > e.knee || branches[e.id].v < -e.reverse)));
    for (const e of conductingRoutes(bare,branches,positive,negative)) {
      if (e.knee) unprotected.add(e.id);
    }
  }
  const shunts = new Map();
  for (const e of loads) {
    if (e.link || !e.g || reachable([e.a],wires).has(e.b)) continue;
    for (const meter of path(e.a,e.b,links)) {
      if (meter.kind === 'ammeter') shunts.set(meter.id,e.id);
    }
  }
  for (const e of parts) {
    const {id, a, b, kind} = e;
    const {v, i, p} = branches[id];
    if (a === b) {
      add('warn','bypass',[id],id + ' 两端接在同一片金属夹或同一条电源轨上，没有压差。');
      continue;
    }
    if (kind === 'voltmeter') {
      // Remove just this meter, not every instrument. Two meters connected
      // in series across the rails are themselves a valid voltage divider.
      const reference = reachable(endpoints,conductors.filter(other => other !== e));
      if (!reference.has(a) || !reference.has(b)) {
        branches[id].v = null;
        for (const n of grounded) if (!reference.has(n)) unreliable.add(n);
        if (grounded.has(a) && grounded.has(b))
          add('warn','floating',[id],id + ' 的表笔接到了悬空端，读数由仪表输入阻抗决定，不能当作可靠的节点电压。');
      }
    }
    if (kind === 'ammeter') {
      let reason = '';
      if (shortIds.has(id)) reason = '电流档接入了电源的低阻路径。';
      else if (shunts.has(id)) reason = '电流档旁路了 ' + shunts.get(id) + '。';
      else {
        const chain = seriesShunt(e,loads,wires,endpoints);
        if (chain) reason = '电流档旁路了 ' + chain.join('、') + '。';
      }
      if (reason) reason += '先断电，再把电流表串入待测支路。';
      if (Math.abs(i) > 0.2 + 1e-10) reason += '电流超过模拟 200 mA 量程。显示的是计算电流，未模拟保险丝熔断。';
      if (reason) add('danger','meter',[id],id + ' ' + reason);
      if (reachable([a],wires).has(b)) add('warn','bypass',[id],id + ' 两端还有经过跳线或闭合开关的通路，电流表只能测到部分电流。');
    }
    if (e.g && !e.link && kind !== 'voltmeter') {
      const throughWire = reachable([a], wires).has(b);
      if (throughWire) add('warn','bypass',[id],id + ' 两端还有经跳线或闭合开关的低阻路径，负载可能被旁路。');
    }
    if (v === null) continue;
    if (e.watts && p > e.watts + 1e-10)
      add('danger','overload',[id],id + ' 耗散功率超过设定的 ' + e.watts + ' W，可能过热。请降压或重新选择限流电阻。');
    if (e.reverse && -v > e.reverse + 1e-10)
      add('info','breakdown',[id],id + ' 进入反向稳压区。稳压管允许在额定范围内这样工作，还要检查耗散功率。');
    const direct = !shorted && fromP.has(a) && fromN.has(b);
    const directZener = !shorted && e.reverse && fromN.has(a) && fromP.has(b) && v < -e.reverse;
    if ((direct && (e.light || v > e.knee)) || directZener || unprotected.has(id))
      add('warn','ballast',[id],id + ' 的支路没有串联限流电阻，电流取决于电源限流、接触电阻和器件特性。');
    if (!e.light) continue;
    if (v < -5 - 1e-10) add('danger','reverse',[id],id + ' 反向电压超过演示上限 5 V，有击穿风险。这里只算越限前的反压，未模拟损坏后的电流。');
    else if (v < -0.01) add('warn','polarity',[id],id + ' 承受反向电压，检查阳极和阴极的方向。');
    if (i > 0.02 + 1e-10)
      add('danger','overload',[id],id + ' 正向电流超过演示上限 20 mA，可能损坏。请断电检查串联电阻。');
    const left = reachable([a], links), right = reachable([b], links);
    const parallel = lamps.filter(l => left.has(l.a) && right.has(l.b));
    if (!left.has(b) && parallel.length > 1 && parallel[0] === e)
      add('warn','parallel',parallel.map(l=>l.id),'多个 LED 直接并联，真实器件未必均流。请给每个 LED 分别串联限流电阻。');
  }
  const order = {danger:0,warn:1,info:2};
  issues.sort((a,b)=>order[a.level]-order[b.level]);
  return {issues, unreliableNodes:[...unreliable]};
}

export function solve({volts, limit, parts, positive = 'P', negative = 'N'} = {}) {
  try {
    if (!between(volts, 0, 12) || !between(limit, 1e-6, 1)) throw Error('请检查电压与限流设置，计算单位是 V 和 A。');
    if (!RAILS.includes(positive) || !RAILS.includes(negative) || positive === negative)
      throw Error('需要两个不同的有效电源节点。');
    if (!Array.isArray(parts)) throw Error('缺少元件表。');
    const devices = parts.map(device);
    if (new Set(devices.map(e=>e.id)).size !== devices.length) throw Error('元件编号重复。');
    const live = devices.filter(e => e.g && e.a !== e.b);
    const nodesInUse = reachable([positive,negative], live);
    nodesInUse.delete(negative);
    const names = [...nodesInUse, negative];
    const edges = live.filter(e => nodesInUse.has(e.a) || nodesInUse.has(e.b));
    for (const e of edges) {
      e.u = names.indexOf(e.a);
      e.w = names.indexOf(e.b);
    }
    const n = names.length;
    let x = operatingPoint(edges, n, volts);
    const limited = (volts - x[0]) / SOURCE_R > limit + 1e-11;
    if (limited) x = operatingPoint(edges, n, volts, limit, x);
    const nodes = Object.fromEntries(RAILS.map(name => [name, null]));
    names.forEach((name,k) => nodes[name] = x[k]);
    const branches = Object.create(null);
    const kcl = new Float64Array(n);
    for (const e of devices) {
      const v = e.a === e.b ? 0 : nodes[e.a] == null || nodes[e.b] == null ? null : nodes[e.a] - nodes[e.b];
      const i = v == null ? 0 : current(e, v);
      branches[e.id] = {v,i,p:v == null ? 0 : v*i};
      if (e.u != null) {
        kcl[e.u] += i;
        kcl[e.w] -= i;
      }
    }
    // Measure at the reference terminal to avoid subtracting two nearly
    // identical potentials at the high end of a wire carrying a few nA.
    const voltage = x[0], amps = limited ? limit : -kcl[n-1];
    kcl[0] -= amps;
    kcl[n-1] += amps;
    const residual = Math.max(...kcl.map(Math.abs), Math.abs(amps - Math.min(limit,(volts-voltage)/SOURCE_R)));
    if (!(residual < 1e-9) || amps < -1e-10 || x.some(v => v < -1e-7 || v > volts + 1e-7))
      throw Error('电压或电流未通过节点平衡检查，当前没有可信读数。');
    const {issues,unreliableNodes} = inspect(devices,positive,negative,limited,voltage,branches);
    return {ok:true,voltage,current:Math.max(0,amps),limited,nodes,unreliableNodes,branches,issues,residual};
  } catch (error) {
    return {ok:false,error:error.message};
  }
}
