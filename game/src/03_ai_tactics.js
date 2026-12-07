// 03_ai_tactics.js — ホームアンカー（1-2-1 ダイヤ）・最寄り1人プレス/2番目パスコース遮断・走り込み・GKダイブ・操作切替
const AI_FORM = [[0.045, 0.5], [0.26, 0.5], [0.45, 0.30], [0.45, 0.70], [0.62, 0.5]]; // GK,D,M,M,F（自陣正規化）
function AI_makePlayers(st) {
  const out = [];
  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < 5; i++) {
      out.push({
        idx: team * 5 + i, team: team, num: MC_NUMS[team][i], isGK: i === 0,
        ax: MC_anchorX(team, AI_FORM[i][0]), ay: MC_anchorY(AI_FORM[i][1]),
        x: 0, y: 0, vx: 0, vy: 0, facing: team === 0 ? 0 : Math.PI,
        stamina: 100, walk: 0, hold: 0, diving: 0, diveY: 0, lastTouch: -99
      });
    }
  }
  return out;
}
function AI_resetPositions(st) {
  for (const p of st.players) {
    p.x = p.ax; p.y = p.ay; p.vx = 0; p.vy = 0; p.stamina = 100;
    p.walk = 0; p.hold = 0; p.diving = 0; p.facing = p.team === 0 ? 0 : Math.PI;
  }
}
function AI_passTarget(st, from) {
  const p = st.players[from];
  const dir = p.team === 0 ? 1 : -1;
  let best = -1, bs = -1e9;
  for (const t of st.players) {
    if (t.team !== p.team || t.idx === from || t.isGK) continue;
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    if (d < 40 || d > 420) continue;
    let s = dir * (t.x - p.x) * 1.1 - Math.abs(t.y - p.y) * 0.3 - d * 0.25;
    for (const e of st.players) if (e.team !== p.team && !e.isGK) { const ed = Math.hypot(e.x - t.x, e.y - t.y); if (ed < 46) s -= (46 - ed) * 1.5; }
    if (s > bs) { bs = s; best = t.idx; }
  }
  return best >= 0 ? best : (from === 4 ? 3 : 4);
}
function AI_gk(st, p) {
  const b = st.ball;
  const gx = p.team === 0 ? MC_PL + 16 : MC_PR - 16;
  if (p.diving > 0) {
    p.diving--;
    const dy = p.diveY - p.y;
    p.vy += Math.max(-4.5, Math.min(4.5, dy * 0.3)) * 0.5;
    p.vx += (p.team === 0 ? 1.6 : -1.6) * 0.4;
  } else {
    const toward = p.team === 0 ? b.vx < -2.5 : b.vx > 2.5;
    const near = Math.abs((p.team === 0 ? MC_PL : MC_PR) - b.x) < 320 && b.z < 30;
    if (toward && near && b.holder < 0) { p.diving = 28; p.diveY = Math.max(MC_MOUTH_T + 4, Math.min(MC_MOUTH_B - 4, b.y + b.vy * 10)); }
    else {
      const ty = Math.max(MC_MOUTH_T + 6, Math.min(MC_MOUTH_B - 6, b.y));
      p.vx += (gx - p.x) * 0.08; p.vy += (ty - p.y) * 0.14;
      p.vx *= 0.75; p.vy *= 0.75;
    }
  }
  p.x += p.vx; p.y += p.vy;
  p.x = Math.max(MC_PL + 6, Math.min(MC_PR - 6, p.x));
  p.y = Math.max(MC_MOUTH_T - 14, Math.min(MC_MOUTH_B + 14, p.y));
  p.walk += 0.1;
}
function AI_celebrate(st, p) {
  const fi = st.freezeInfo;
  if (fi && p.team === fi.team && !p.isGK) {
    // 歓喜: ゴール（ボール位置）へ hash でずれて集まり hop
    const ox = (HN_hash2d(st.seed, p.idx, 1) - 0.5) * 90, oy = (HN_hash2d(st.seed, p.idx, 2) - 0.5) * 130;
    const tx = st.ball.x + (p.team === 0 ? -46 : 46) + ox, ty = st.ball.y + oy;
    p.vx += (tx - p.x) * 0.02; p.vy += (ty - p.y) * 0.02;
    p.vx *= 0.9; p.vy *= 0.9;
    p.x += p.vx; p.y += p.vy; p.walk += 0.34;
    p.facing = Math.atan2(st.ball.y - p.y, st.ball.x - p.x);
  } else {
    p.vx += (p.ax - p.x) * 0.01; p.vy += (p.ay - p.y) * 0.01;
    p.vx *= 0.92; p.vy *= 0.92;
    p.x += p.vx; p.y += p.vy; p.walk += 0.08;
  }
}
function AI_update(st) {
  const b = st.ball;
  const posTeam = b.holder >= 0 ? st.players[b.holder].team : -1;
  // チーム別: 最寄り1人=プレス、2番目=遮断。攻めている側は保持者に近い別味方1人が走り込み。
  const press = [-1, -1], cover = [-1, -1], runner = [-1, -1], freeFoe = [-1, -1];
  if (posTeam >= 0) {
    for (let team = 0; team < 2; team++) {
      if (team === posTeam) continue;
      let b1 = -1, d1 = 1e18, b2 = -1, d2 = 1e18;
      for (const p of st.players) {
        if (p.team !== team || p.isGK) continue;
        const d = (p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y);
        if (d < d1) { d2 = d1; b2 = b1; d1 = d; b1 = p.idx; } else if (d < d2) { d2 = d; b2 = p.idx; }
      }
      press[team] = b1; cover[team] = b2;
      let f1 = -1, fd = 1e18;
      for (const p of st.players) if (p.team === team && !p.isGK && p.idx !== b2 && p.idx !== b1) { const d = (p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y); if (d < fd) { fd = d; f1 = p.idx; } }
      freeFoe[team] = f1;
    }
    let r1 = -1, rd = 1e18;
    for (const p of st.players) {
      if (p.team !== posTeam || p.isGK || p.idx === b.holder) continue;
      const d = (p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y);
      if (d < rd && d < 300 * 300) { rd = d; r1 = p.idx; }
    }
    runner[posTeam] = r1;
  }
  for (const p of st.players) {
    if (st.phase === MS_FREEZE) { AI_celebrate(st, p); continue; }
    if (st.phase !== MS_PLAYING) { p.walk += 0.04; continue; }
    if (p.isGK) { AI_gk(st, p); continue; }
    const own = posTeam === p.team;
    // ホームアンカー: anchor*0.65 + ball*0.35 + 陣営方向補正
    let tx = p.ax * 0.65 + b.x * 0.35 + (own ? (p.team === 0 ? 10 : -10) : (p.team === 0 ? -16 : 16));
    let ty = p.ay * 0.65 + b.y * 0.35;
    let spd = 1.4, sprint = false;
    if (!own && p.idx === press[p.team]) { tx = b.x; ty = b.y; spd = 1.95; sprint = true; }
    else if (!own && p.idx === cover[p.team]) {
      const gx = p.team === 0 ? MC_PL : MC_PR;
      let cx = (b.x + gx) * 0.5, cy = (b.y + MC_CY) * 0.5;
      if (freeFoe[p.team] >= 0) { const f = st.players[freeFoe[p.team]]; cx = cx * 0.45 + ((b.x + f.x) * 0.5) * 0.55; cy = cy * 0.45 + ((b.y + f.y) * 0.5) * 0.55; }
      tx = cx; ty = cy; spd = 1.6;
    }
    if (own && p.idx === runner[p.team]) { tx = p.x + (p.team === 0 ? 130 : -130); ty = p.y + (p.ay < MC_CY ? -55 : 55); spd = 1.85; sprint = true; }
    if (b.holder === p.idx) {
      p.hold++;
      const isActiveHuman = p.team === 0 && p.idx === st.active;
      if (!isActiveHuman) {
        const gx = p.team === 0 ? MC_PR : MC_PL;
        const distGoal = Math.abs(gx - p.x);
        const roll = HN_hash2d(st.seed, p.idx, st.tick);
        if (distGoal < 240 && roll > 0.62) { BP_shoot(st, p.idx, 0.55 + roll * 0.4); }
        else if (p.hold > 32) { BP_pass(st, p.idx, AI_passTarget(st, p.idx)); p.hold = 0; }
        tx = p.x + (p.team === 0 ? 26 : -26); ty = p.y; spd = own ? 1.5 : 1.2; sprint = false;
      }
    }
    if (p.team === 0 && p.idx === st.active) {
      const mv = IK_moveVec(st);
      if (mv.mx !== 0 || mv.my !== 0) { tx = p.x + mv.mx * 70; ty = p.y + mv.my * 70; spd = mv.sprint && p.stamina > 6 ? 2.5 : 1.7; sprint = mv.sprint && p.stamina > 6; }
    }
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
    const want = Math.min(spd, d * 0.25);
    p.vx += ((dx / d) * want - p.vx) * 0.3;
    p.vy += ((dy / d) * want - p.vy) * 0.3;
    p.x += p.vx; p.y += p.vy;
    p.x = Math.max(MC_PL + 10, Math.min(MC_PR - 10, p.x));
    p.y = Math.max(MC_PT + 10, Math.min(MC_PB - 10, p.y));
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > 0.4) p.facing = Math.atan2(p.vy, p.vx);
    p.walk += sp * 0.3;
    if (sprint && sp > 1.2) p.stamina = Math.max(4, p.stamina - 0.24); else p.stamina = Math.min(100, p.stamina + 0.07);
    if (sprint && sp > 1.6 && st.tick % 4 === 0) HN_spawn(st.fx, p.x - p.vx * 3, p.y + 5, (HN_hash2d(st.seed, p.idx, st.tick) - 0.5) * 0.8, -0.2, 16, 'rgba(190,170,130,0.5)', 3, 0);
  }
  AI_switch(st, posTeam);
}
function AI_switch(st, posTeam) {
  const b = st.ball;
  if (posTeam === 0 && b.holder >= 0 && !st.players[b.holder].isGK) { st.active = b.holder; return; }
  let best = -1, bd = 1e18;
  for (const p of st.players) { if (p.team !== 0 || p.isGK) continue; const d = (p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y); if (d < bd) { bd = d; best = p.idx; } }
  if (best < 0) return;
  const cur = st.players[st.active];
  const cd = (cur.x - b.x) * (cur.x - b.x) + (cur.y - b.y) * (cur.y - b.y);
  if (st.input.switchPressed || cd - bd > 70 * 55) { st.active = best; cur.diving = 0; }
  st.input.switchPressed = false;
}
