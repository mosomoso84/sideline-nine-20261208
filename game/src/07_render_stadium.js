// 07_render_stadium.js — 芝縦ストライプ・白線・3段スタンドと観客呼吸揺れ・広告ボード・エンブレム・ライトコーン・台形ネット（突き刺さり引き）
function RS_rr(ctx, x, y, w, h, r) {
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
  else ctx.fillRect(x, y, w, h);
}
function RS_drawStadium(ctx, st) {
  ctx.fillStyle = '#12141c';
  ctx.fillRect(0, 0, MC_W, MC_H);
  const sw = (MC_PR - MC_PL) / 13;                       // 縦ストライプ 13 分割（約65px）
  for (let i = 0; i < 13; i++) {
    ctx.fillStyle = i % 2 ? MC_GRASS_B : MC_GRASS_A;
    ctx.fillRect(MC_PL + i * sw, MC_PT, sw + 1, MC_PB - MC_PT);
  }
  RS_cones(ctx);
  RS_lines(ctx);
  RS_boards(ctx);
  RS_stand(ctx, st, true);
  RS_stand(ctx, st, false);
  RS_net(ctx, st, 0);
  RS_net(ctx, st, 1);
}
function RS_cones(ctx) {
  const cs = [[MC_PL + 6, MC_PT + 6, 1, 1], [MC_PR - 6, MC_PT + 6, -1, 1], [MC_PL + 6, MC_PB - 6, 1, -1], [MC_PR - 6, MC_PB - 6, -1, -1]];
  ctx.fillStyle = 'rgba(255,255,220,0.04)';              // ナイトスタジアムの薄いライトコーン
  for (const c of cs) {
    ctx.beginPath();
    ctx.moveTo(c[0], c[1]);
    ctx.lineTo(c[0] + c[2] * 300, c[1] + c[3] * 95);
    ctx.lineTo(c[0] + c[2] * 95, c[1] + c[3] * 300);
    ctx.closePath(); ctx.fill();
  }
}
function RS_lines(ctx) {
  ctx.strokeStyle = MC_LINE;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(MC_PL, MC_PT, MC_PR - MC_PL, MC_PB - MC_PT);   // 外枠
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(MC_CX, MC_PT); ctx.lineTo(MC_CX, MC_PB); ctx.stroke();  // センターライン
  ctx.beginPath(); ctx.arc(MC_CX, MC_CY, MC_CIRCLE_R, 0, Math.PI * 2); ctx.stroke();  // センターサークル
  ctx.fillStyle = MC_LINE;
  ctx.fillRect(MC_CX - 2, MC_CY - 2, 4, 4);                                            // スポット
  ctx.strokeRect(MC_PL, MC_CY - MC_PEN_H / 2, MC_PEN_D, MC_PEN_H);                     // ペナルティエリア左右
  ctx.strokeRect(MC_PR - MC_PEN_D, MC_CY - MC_PEN_H / 2, MC_PEN_D, MC_PEN_H);
  ctx.strokeRect(MC_PL, MC_CY - MC_GA_H / 2, MC_GA_D, MC_GA_H);                        // ゴールエリア左右
  ctx.strokeRect(MC_PR - MC_GA_D, MC_CY - MC_GA_H / 2, MC_GA_D, MC_GA_H);
}
function RS_boards(ctx) {
  ctx.fillStyle = '#161a26';                              // ピッチ境界の広告パネル + 左右壁(幅32)
  ctx.fillRect(24, 82, 912, 6);
  ctx.fillRect(24, 488, 912, 6);
  ctx.fillRect(24, MC_PT, MC_WALL, MC_PB - MC_PT);
  ctx.fillRect(MC_PR, MC_PT, MC_WALL, MC_PB - MC_PT);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  const words = ['MF CUP', 'HERMES', 'SHE-NINE', 'ANE LAB', 'SIDE 9'];
  for (let i = 0; i < 5; i++) {
    const x = 120 + i * 180;
    ctx.fillText(words[i], x, 87);
    ctx.fillText(words[4 - i], x, 493);
  }
  ctx.save();
  ctx.translate(40, MC_CY); ctx.rotate(-Math.PI / 2); ctx.fillText('SIDELINE NINE', 0, 0); ctx.restore();
  ctx.save();
  ctx.translate(920, MC_CY); ctx.rotate(Math.PI / 2); ctx.fillText('MF SOCCER', 0, 0); ctx.restore();
}
function RS_stand(ctx, st, topSt) {
  const y0 = topSt ? MC_STAND_T0 : MC_STAND_B0;
  const bands = topSt
    ? [[y0, 13, '#3a3f4c'], [y0 + 13, 13, '#252d4b'], [y0 + 26, 14, '#333949']]
    : [[y0, 14, '#333949'], [y0 + 14, 13, '#252d4b'], [y0 + 27, 13, '#3a3f4c']];   // 階段状（濃グレー/紺）
  for (const bd of bands) { ctx.fillStyle = bd[2]; ctx.fillRect(24, bd[0], 912, bd[1]); }
  const freezing = st.phase === MS_FREEZE && st.freezeInfo;
  const waveX = freezing ? ((st.phaseTick * 7) % (MC_W + 240)) - 120 : -999;       // X位相差ウェーブ
  let id = 0;
  for (let row = 0; row < 3; row++) {
    const bd = bands[row];
    const baseY = topSt ? bd[0] + bd[1] - 8 : bd[0] + 1;
    for (let x = 34; x < 926; x += 14, id++) {
      const breathe = (HN_hash2d(st.seed, id, st.tick >> 3) - 0.5) * 1.4;           // 通常は呼吸揺れのみ
      let dy = breathe, arms = false, flag = false;
      if (freezing && Math.abs(x - waveX) < 70) { dy = -4; arms = true; flag = HN_hash2d(st.seed, id, 99) < 0.15; }
      const redSide = x < 480;                                                        // 左半分 RED 系・右半分 BLUE 系
      const pal = redSide ? ['#b3504f', '#8a3a3a'] : ['#4f6bb3', '#3a4a8a'];
      ctx.fillStyle = pal[id % 2];
      RS_rr(ctx, x - 5, baseY + dy, 10, 5, 2);                                        // 肩 10×5 角丸
      ctx.beginPath(); ctx.arc(x, baseY + dy - 3, 3, 0, Math.PI * 2); ctx.fill();     // 頭 r3
      if (arms) {
        ctx.strokeStyle = pal[id % 2]; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - 3, baseY + dy - 4); ctx.lineTo(x - 6, baseY + dy - 11);
        ctx.moveTo(x + 3, baseY + dy - 4); ctx.lineTo(x + 6, baseY + dy - 11);
        ctx.stroke();                                                                  // 両腕 Y字
      }
      if (flag) {
        const fw = HN_hash2d(st.seed, id, st.tick >> 2) > 0.5 ? 1 : -1;
        ctx.fillStyle = freezing ? MC_TCOL[st.freezeInfo.team] : pal[0];
        ctx.fillRect(x + 6 * fw, baseY + dy - 14, 3, 9);                               // 小旗 3×9px
      }
    }
  }
}
function RS_net(ctx, st, side) {
  const gx = side === 0 ? MC_PL : MC_PR, dir = side === 0 ? -1 : 1;
  const b = st.ball;
  let pullY = 0, pullX = 0;                                                            // ネット後ろ辺中点の引き（突き刺さり感）
  if ((side === 0 && b.x < MC_PL) || (side === 1 && b.x > MC_PR)) {
    pullY = Math.max(-8, Math.min(8, (b.y - MC_CY) * 0.25));
    pullX = Math.max(-6, Math.min(6, (Math.abs(b.x - gx) - 6) * 0.4)) * dir;
  }
  let shake = 0;
  if (st.phase === MS_FREEZE && st.freezeInfo) {
    const near = (side === 1 && st.freezeInfo.team === 0) || (side === 0 && st.freezeInfo.team === 1);
    if (near) shake = (HN_hash2d(st.seed, side, st.tick >> 2) - 0.5) * 4 * Math.max(0, 1 - st.phaseTick / 50);
  }
  const bx = gx + dir * MC_NET_D + pullX, bym = MC_CY + pullY + shake;                 // 後ろ辺（上端はポスト分 -14）
  ctx.fillStyle = 'rgba(230,236,245,0.13)';
  ctx.beginPath();                                                                     // 台形ネット面
  ctx.moveTo(gx, MC_MOUTH_T); ctx.lineTo(bx, MC_MOUTH_T + MC_POST_TOP);
  ctx.lineTo(bx, MC_MOUTH_B + MC_POST_TOP); ctx.lineTo(gx, MC_MOUTH_B);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {                                                        // 菱形メッシュ
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(gx + (bx - gx) * t, MC_MOUTH_T + (MC_POST_TOP) * t);
    ctx.lineTo(gx + (bx - gx) * t, MC_MOUTH_B + (MC_POST_TOP) * t);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    ctx.beginPath();
    ctx.moveTo(gx, MC_MOUTH_T + (MC_MOUTH_B - MC_MOUTH_T) * t);
    ctx.lineTo(bx, MC_MOUTH_T + MC_POST_TOP + ((MC_MOUTH_B + MC_POST_TOP) - (MC_MOUTH_T + MC_POST_TOP)) * t);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;                                      // 白クロスバー（後ろ上辺）
  ctx.beginPath(); ctx.moveTo(bx, MC_MOUTH_T + MC_POST_TOP); ctx.lineTo(bx, MC_MOUTH_B + MC_POST_TOP); ctx.stroke();
  ctx.fillStyle = '#f4f6fa';                                                           // ポスト
  ctx.fillRect(gx - 2, MC_MOUTH_T - 3, 4, 6);
  ctx.fillRect(gx - 2, MC_MOUTH_B - 3, 4, 6);
}
function RS_emblem(ctx, x, y, team) {
  if (team === 0) {                                                                    // 盾+星（RED）
    ctx.fillStyle = '#e03131';
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 9, y - 9); ctx.lineTo(x + 9, y + 2);
    ctx.lineTo(x, y + 11); ctx.lineTo(x - 9, y + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 5, a2 = a + Math.PI / 5;
      ctx.lineTo(x + Math.cos(a) * 5, y - 1 + Math.sin(a) * 5);
      ctx.lineTo(x + Math.cos(a2) * 2, y - 1 + Math.sin(a2) * 2);
    }
    ctx.closePath(); ctx.fill();
  } else {                                                                             // ストライプ（BLUE）
    ctx.fillStyle = '#3b5bdb';
    RS_rr(ctx, x - 9, y - 9, 18, 18, 4);
    ctx.fillStyle = '#dce4ff';
    for (let i = 0; i < 3; i++) ctx.fillRect(x - 6 + i * 5, y - 7, 2, 14);
  }
}
