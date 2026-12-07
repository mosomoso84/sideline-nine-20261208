// 05_input_kit.js — キーボード状態・入力スクリプト注入器（dispatch）・tick基準のチャージ計時とキーエッジ検出
const IK_MAP = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ShiftLeft: 'shift', ShiftRight: 'shift', KeyX: 'x', KeyZ: 'z', KeyQ: 'q' };
function IK_createInput() { return { keys: {}, prev: {}, queue: [], charge: -1, switchPressed: false }; }
function IK_bind(st) {
  const h = function (down) {
    return function (ev) {
      const k = IK_MAP[ev.code];
      if (k !== undefined) { st.input.keys[k] = down; ev.preventDefault(); }
    };
  };
  window.addEventListener('keydown', h(true));
  window.addEventListener('keyup', h(false));
}
// 決定論入力スクリプト: 指定 tick にキー状態を注入する（ショット台本専用）
function IK_dispatch(st, atTick, key, down) { st.input.queue.push({ t: atTick, key: key, down: down }); }
function IK_update(st) {
  const inp = st.input;
  while (inp.queue.length > 0 && inp.queue[0].t <= st.tick) { const e = inp.queue.shift(); inp.keys[e.key] = e.down; }
  const b = st.ball;
  const mine = b.holder >= 0 && st.players[b.holder].team === 0;   // RED が保持中のみチャージ有効
  if (inp.keys.z && mine) {
    inp.charge = inp.charge < 0 ? 1 : Math.min(inp.charge + 1, 34);
  } else if (!inp.keys.z && inp.charge > 0) {
    if (inp.charge >= 6 && b.holder >= 0) BP_shoot(st, b.holder, inp.charge / 34);
    inp.charge = -1;
  }
  if (inp.charge > 0 && !mine) inp.charge = -1;
  const xEdge = !!inp.keys.x && !inp.prev.x;
  if (xEdge && b.holder >= 0 && st.players[b.holder].team === 0) BP_pass(st, b.holder, AI_passTarget(st, b.holder));
  if (inp.keys.q && !inp.prev.q) inp.switchPressed = true;
  inp.prev = { w: !!inp.keys.w, a: !!inp.keys.a, s: !!inp.keys.s, d: !!inp.keys.d, shift: !!inp.keys.shift, x: !!inp.keys.x, z: !!inp.keys.z, q: !!inp.keys.q };
}
function IK_moveVec(st) {
  const k = st.input.keys;
  let mx = (k.d ? 1 : 0) - (k.a ? 1 : 0);
  let my = (k.s ? 1 : 0) - (k.w ? 1 : 0);
  const l = Math.hypot(mx, my);
  if (l > 0) { mx /= l; my /= l; }
  return { mx: mx, my: my, sprint: !!k.shift };
}
