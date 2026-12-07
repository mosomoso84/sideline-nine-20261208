// 08_render_players.js — 選手（歩行/歓喜/ダイブ）・ボールと空中/地上2本軌跡・影・スタミナ円弧・プレスリング・パスガイド記号
function RP_pressFx(ctx, st) {
  const b = st.ball;
  if (b.holder < 0 || st.phase !== MS_PLAYING) return;
  const posTeam = st.players[b.holder].team;
  for (let team = 0; team < 2; team++) {
    if (team === posTeam) continue;
    let bi = -1, bd = 1e18, b2 = -1, d2 = 1e18;
    for (const p of st.players) {
      if (p.team !== team || p.isGK) continue;
      const d = (p.x - b.x) * (p.x - b.x) + (p.y - b.y) * (p.y - b.y);
      if (d < bd) { d2 = bd; b2 = bi; bd = d; bi = p.idx; } else if (d < d2) { d2 = d; b2 = p.idx; }
    }
    if (bi >= 0) {
      const p = st.players[bi];
      ctx.strokeStyle = 'rgba(255,70,60,0.85)'; ctx.lineWidth = 1.5;                  // 足元赤点線リング
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(p.x, p.y + 6, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      const a = Math.atan2(b.y - p.y, b.x - p.x);                                      // 進行シェブロン >>
      ctx.save(); ctx.translate(p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(2, 0); ctx.lineTo(-3, 4);
      ctx.moveTo(1, -4); ctx.lineTo(6, 0); ctx.lineTo(1, 4); ctx.stroke();
      ctx.restore();
      if (b2 >= 0) {                                                                   // 距離が近いほど薄い警戒鎖線
        const al = Math.max(0.06, 0.3 - Math.hypot(p.x - b.x, p.y - b.y) / 900);
        ctx.strokeStyle = 'rgba(255,90,80,' + al.toFixed(3) + ')'; ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
}
function RP_guide(ctx, st) {
  const b = st.ball;
  if (b.guideFlag <= 0 || b.guideFrom < 0 || b.guideTo < 0) return;
  const p1 = st.players[b.guideFrom], p2 = st.players[b.guideTo];
  const al = Math.min(0.8, b.guideFlag / 20);
  ctx.strokeStyle = 'rgba(120,235,255,' + al.toFixed(3) + ')';                        // 淡いシアン破線ガイド
  ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(p2.x, p2.y + 4, 12, 0, Math.PI * 2); ctx.stroke();          // 受け手二重リング
  ctx.beginPath(); ctx.arc(p2.x, p2.y + 4, 16, 0, Math.PI * 2); ctx.stroke();
}
function RP_player(ctx, st, p) {
  const fi = st.freezeInfo;
  const celebrating = st.phase === MS_FREEZE && fi && p.team === fi.team && !p.isGK;
  const hop = celebrating ? -Math.abs(Math.sin(p.walk)) * 4 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';                                                  // 足元楕円影
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  const col = p.isGK ? MC_GKCOL[p.team] : MC_TCOL[p.team];
  ctx.save();
  ctx.translate(p.x, p.y + hop);
  if (p.diving > 0) { ctx.rotate(p.team === 0 ? -0.5 : 0.5); ctx.scale(1.3, 0.85); }   // ダイブは伸体
  ctx.rotate(p.facing);
  const leg = Math.sin(p.walk) * 5;                                                    // 歩行位相 ±5px の足2本
  ctx.strokeStyle = '#20242e'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-2, -5); ctx.lineTo(-2 + leg, -9);
  ctx.moveTo(-2, 5); ctx.lineTo(-2 - leg, 9);
  ctx.stroke();
  if (celebrating) {                                                                   // 歓喜は両腕 Y字
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(-5, -13); ctx.moveTo(0, 6); ctx.lineTo(-5, 13);
    ctx.stroke();
  }
  ctx.fillStyle = col;                                                                 // 向きに回転する肩楕円 22×14
  ctx.strokeStyle = MC_TCOL_D[p.team]; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = MC_SKIN;                                                             // 頭 r6
  ctx.beginPath(); ctx.arc(3, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#20242e'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';                                                           // 背番号 太字11px
  ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(p.num), p.x, p.y + hop - 9);
  if (p.team === 0 && p.idx === st.active) RP_gauge(ctx, p);                           // アクティブのスタミナ円弧
}
function RP_gauge(ctx, p) {
  const r = 15, f = p.stamina / 100;                                                   // 残量円弧ゲージ（緑→黄→赤）
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y + 7, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = f > 0.55 ? '#51cf66' : (f > 0.25 ? '#fcc419' : '#ff4a3a');
  ctx.beginPath(); ctx.arc(p.x, p.y + 7, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke();
}
function RP_ballTrail(ctx, st) {
  const b = st.ball, h = b.hist;
  if (h.length < 3 || b.holder >= 0) return;
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';                                                // 地上影軌道（薄い黒破線）
  ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
  ctx.beginPath(); ctx.moveTo(h[0].x, h[0].y);
  for (const q of h) ctx.lineTo(q.x, q.y);
  ctx.stroke(); ctx.setLineDash([]);
  if (b.scrape > 0) {                                                                  // グラウンダーの芝擦れトレイル（暗い緑）
    ctx.strokeStyle = 'rgba(18,58,24,0.35)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(h[Math.max(0, h.length - 7)].x, h[Math.max(0, h.length - 7)].y);
    for (let i = Math.max(0, h.length - 7); i < h.length; i++) ctx.lineTo(h[i].x, h[i].y);
    ctx.stroke();
  }
  for (let i = 1; i < h.length; i++) {                                                 // 空中軌道（オレンジ→黄の太い勾配帯）
    const q0 = h[i - 1], q1 = h[i];
    if (q0.z < 2 && q1.z < 2) continue;
    const t = i / h.length;
    ctx.strokeStyle = 'rgba(' + (255) + ',' + Math.round(130 + t * 80) + ',' + Math.round(40 + t * 20) + ',' + (0.25 + t * 0.5).toFixed(3) + ')';
    ctx.lineWidth = 1 + t * 4;
    ctx.beginPath(); ctx.moveTo(q0.x, q0.y - q0.z); ctx.lineTo(q1.x, q1.y - q1.z); ctx.stroke();
  }
  if (b.z > 8) {                                                                       // ロブ可視化: 明るい点線の弧 + ボール〜影の縦破線（描画のみ・決定論不変）
    ctx.strokeStyle = 'rgba(255,240,130,0.92)';                                       // 弧の頂点付近を歩く明るい黄の点線
    ctx.lineWidth = 2; ctx.setLineDash([2, 6]);
    ctx.beginPath();
    let started = false;
    for (const q of h) { if (q.z > 2) { if (!started) { ctx.moveTo(q.x, q.y - q.z); started = true; } else ctx.lineTo(q.x, q.y - q.z); } }
    if (started) ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';                                       // ボールと真下の影を結ぶ縦破線
    ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(b.x, b.y - b.z); ctx.lineTo(b.x, b.y + 4); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';                                        // 着弾予測リング（地面の影位置）
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 4, 9, 3.6, 0, 0, Math.PI * 2); ctx.stroke();
    if (b.z > 22) {                                                                    // LOB! 文字は補助（主役は弧と縦破線）
      ctx.font = "bold 15px system-ui"; ctx.textAlign = "center";
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(10,20,10,0.75)";
      ctx.strokeText("LOB!", b.x + 26, b.y - b.z - 8);
      ctx.fillStyle = "#ffe97a"; ctx.fillText("LOB!", b.x + 26, b.y - b.z - 8);
    }
  }
}
function RP_ball(ctx, st) {
  const b = st.ball;
  const shadowK = 1 / (1 + b.z * 0.02);                                                // z が上がるほど影は小さく薄く
  ctx.fillStyle = 'rgba(0,0,0,' + (0.35 * shadowK).toFixed(3) + ')';
  const tight = b.scrape > 0 && b.z < 1 ? 2 : 4;                                       // グラウンダーは影直下密着
  ctx.beginPath(); ctx.ellipse(b.x, b.y + tight, BP_R * shadowK + 1, (BP_R * 0.5) * shadowK + 0.5, 0, 0, Math.PI * 2); ctx.fill();
  const r = BP_R * (1 + b.z * 0.013);                                                  // ボール本体は拡大（カメラ接近）
  ctx.save();
  ctx.translate(b.x, b.y - b.z);
  if (b.scrape > 0 && b.z < 1) { ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.scale(1.1, 0.92); ctx.rotate(-Math.atan2(b.vy, b.vx)); }  // 微スクワッシュ
  if (b.hot > 0) {                                                                     // シュート直後のホットリム（赤黄外光）
    ctx.strokeStyle = 'rgba(255,140,40,' + (b.hot / 20 * 0.8).toFixed(3) + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r + 2.5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,225,90,' + (b.hot / 20 * 0.5).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(0, 0, r + 4.5, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#f7f8fa';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();                                                                          // 柄の角度で回転を示す
  ctx.rotate(b.rot);
  ctx.fillStyle = '#191c22';
  RP_pent(ctx, 0, 0, r * 0.42);                                                        // 中央五角形
  for (let i = 0; i < 5; i++) {                                                        // 外周の五角形風パターン
    const a = i * Math.PI * 2 / 5;
    RP_pent(ctx, Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.2);
  }
  ctx.restore();
  ctx.strokeStyle = '#191c22'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();                     // 外周輪郭
  ctx.restore();
}
function RP_pent(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
}
function RP_drawAll(ctx, st) {
  const ps = st.players.slice().sort((a, b) => a.y - b.y);                             // 奥行き（y順）
  for (const p of ps) RP_player(ctx, st, p);
  RP_ball(ctx, st);
}
