// 04_ball_physics.js — ボールの2D移動+z弾道（空気抵抗・芝摩擦）・広告ボードソフトバウンド・ゴール/GKセーブ判定
const BP_G = 0.16, BP_DRAG = 0.993, BP_GRASS = 0.972, BP_BOUNCE = 0.55, BP_R = 7;
function BP_inMouth(y) { return y > MC_MOUTH_T + 4 && y < MC_MOUTH_B - 4; }
function BP_update(st) {
  const b = st.ball;
  if (b.holder >= 0) {
    const p = st.players[b.holder];
    b.x = p.x + Math.cos(p.facing) * 13; b.y = p.y + Math.sin(p.facing) * 13;
    b.z = 0; b.vx = 0; b.vy = 0; b.vz = 0;
  } else {
    if (b.z > 0 || b.vz > 0) {
      b.z += b.vz; b.vz -= BP_G;
      if (b.z <= 0) {
        b.z = 0;
        const sp = Math.hypot(b.vx, b.vy);
        b.vz = sp > 1.6 ? sp * 0.26 : 0;   // バウンド
      }
      b.vx *= BP_DRAG; b.vy *= BP_DRAG;
    } else { b.vx *= BP_GRASS; b.vy *= BP_GRASS; }
    b.x += b.vx; b.y += b.vy;
    // 上下ボード（ソフトバウンド・詰みなし）
    if (b.y < MC_PT + BP_R) { b.y = MC_PT + BP_R; b.vy = Math.abs(b.vy) * BP_BOUNCE; }
    if (b.y > MC_PB - BP_R) { b.y = MC_PB - BP_R; b.vy = -Math.abs(b.vy) * BP_BOUNCE; }
    // 左右: ゴール口なら通過（判定）、口外はボードで弾む、ネット内は減速停止
    if (BP_inMouth(b.y)) {
      if (st.phase === MS_PLAYING && b.x <= MC_PL - 2) BP_frontGoal(st, 0);
      else if (st.phase === MS_PLAYING && b.x >= MC_PR + 2) BP_frontGoal(st, 1);
      if (b.x < MC_PL || b.x > MC_PR) { b.vx *= 0.4; b.vy *= 0.4; b.vz = 0; b.z = 0; }   // ネットで減速
    } else {
      if (b.x < MC_PL + BP_R) { b.x = MC_PL + BP_R; b.vx = Math.abs(b.vx) * BP_BOUNCE; }
      if (b.x > MC_PR - BP_R) { b.x = MC_PR - BP_R; b.vx = -Math.abs(b.vx) * BP_BOUNCE; }
    }
    b.x = Math.max(MC_PL - MC_NET_D + BP_R, Math.min(MC_PR + MC_NET_D - BP_R, b.x));
    if (st.phase === MS_PLAYING) BP_receive(st);
  }
  b.rot += Math.hypot(b.vx, b.vy) * 0.14 + (b.holder >= 0 ? 0.05 : 0);
  if (st.tick % 2 === 0) { b.hist.push({ x: b.x, y: b.y, z: b.z }); if (b.hist.length > 26) b.hist.shift(); }
  if (b.passFlag > 0) b.passFlag--;
  if (b.guideFlag > 0) b.guideFlag--;
  if (b.hot > 0) b.hot--;
  if (b.scrape > 0) b.scrape--;
}
// ゴールライン通過: gk セーブ優先、無ければ team が得点（goals 配列へ）
function BP_frontGoal(st, side) {
  const b = st.ball;
  const scoringTeam = side === 1 ? 0 : 1;   // side=右なら team0（RED）の得点
  const gk = st.players[scoringTeam === 0 ? 5 : 0];
  if (b.z >= 20) { b.vx = -b.vx * 0.5; b.vz = 1.2; return; }   // クロスバー越え
  const sp = Math.hypot(b.vx, b.vy);
  if (Math.hypot(b.x - gk.x, b.y - gk.y) < 34 && sp > 2.5 && st.tick - gk.lastTouch > 12) {
    gk.lastTouch = st.tick;
    b.x = side === 1 ? MC_PR - BP_R : MC_PL + BP_R;
    b.vx = (side === 1 ? -1 : 1) * (sp * 0.45 + 0.8);
    b.vy = (HN_hash2d(st.seed, gk.idx, st.tick) - 0.5) * 3;
    b.vz = 1.6;
    return;
  }
  const num = b.lastKicker >= 0 ? st.players[b.lastKicker].num : 9;
  b.x = side === 1 ? MC_PR + 12 : MC_PL - 12;
  b.y = Math.max(MC_MOUTH_T + 8, Math.min(MC_MOUTH_B - 8, b.y));
  b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0; b.holder = -1;
  MS_onGoal(st, scoringTeam, num);
}
function BP_receive(st) {
  const b = st.ball;
  if (b.holder >= 0 || b.z > 6) return;
  let best = -1, bd = 15 * 15;
  for (const p of st.players) {
    if (p.idx === b.lastKicker && b.passFlag > 0) continue; // パス直後のキッカー自身は再生成位置（12px）が半径内で即奪取してしまう
    const d = (p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y);
    if (d < bd) { bd = d; best = p.idx; }
  }
  if (best >= 0) {
    b.holder = best; b.lastKicker = best; st.players[best].hold = 0;
    if (st.players[best].team === 0 && !st.players[best].isGK) st.active = best;
  }
}
function BP_pass(st, from, to) {
  const b = st.ball, p = st.players[from], t = st.players[to];
  const lead = 8;
  const tx = t.x + t.vx * lead + (p.team === 0 ? 26 : -26), ty = t.y + t.vy * lead;
  let dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
  const sp = Math.min(7.6, 3.2 + d * 0.012);
  b.holder = -1;
  b.x = p.x + dx * 12; b.y = p.y + dy * 12; b.z = 0.5;
  b.vx = dx * sp; b.vy = dy * sp; b.vz = 1.3;
  b.lastKicker = from;
  b.passFlag = 26; b.scrape = 26;
  b.guideFrom = from; b.guideTo = to; b.guideFlag = 34;   // パス直後数フレームガイドを残す
}
function BP_shoot(st, idx, power) {
  const p = st.players[idx], b = st.ball;
  const gx = p.team === 0 ? MC_PR : MC_PL;
  const gy = MC_CY + (HN_hash2d(st.seed, idx, st.tick) - 0.5) * 34;
  let dx = gx - p.x, dy = gy - p.y;
  const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
  const sp = 4.2 + power * 5.8;
  b.holder = -1;
  b.x = p.x + dx * 12; b.y = p.y + dy * 12; b.z = 1;
  b.vx = dx * sp; b.vy = dy * sp; b.vz = 1.6 + power * 3.4;
  b.lastKicker = idx; b.hot = 20; b.passFlag = 0;
}
