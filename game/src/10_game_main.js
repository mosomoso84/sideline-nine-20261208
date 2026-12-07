// 10_game_main.js — tick 単一駆動のメインループ・HUD（スコアボード/時計/エンブレム/体力バー）・GOAL/FULL TIME バナー統合
const GM_canvas = document.getElementById('game');
const GM_ctx = GM_canvas.getContext('2d');
const GM_info = SD_parse();
const GM_state = MS_createState(GM_info.seed);
SD_setup(GM_state, GM_info.id);
IK_bind(GM_state);
function GM_step(st) {
  st.tick++;
  IK_update(st);
  MS_update(st);
  AI_update(st);
  BP_update(st);
  HN_updateFx(st.fx);
}
function GM_frame() {
  const st = GM_state;
  if (!st.frozen) GM_step(st);
  SD_update(st);
  GM_draw(st);
  requestAnimationFrame(GM_frame);
}
function GM_draw(st) {
  const c = GM_ctx;
  RS_drawStadium(c, st);
  RP_pressFx(c, st);
  RP_guide(c, st);
  RP_ballTrail(c, st);
  RP_drawAll(c, st);
  HN_drawFx(c, st.fx);
  GM_hud(c, st);
  if (st.phase === MS_FREEZE) GM_goalBanner(c, st);
  if (st.phase === MS_FULL) GM_fullTime(c, st);
}
function GM_hud(c, st) {
  const sa = MS_score(st.goals, 0), sb = MS_score(st.goals, 1);
  c.fillStyle = 'rgba(8,10,16,0.74)';                                  // 中央スコアボード
  RS_rr(c, 386, 5, 188, 32, 7);
  c.textAlign = 'center';
  c.fillStyle = '#ffffff';
  c.font = 'bold 17px sans-serif';
  c.fillText('RED ' + sa + ' \u2013 ' + sb + ' BLUE', 468, 27);
  c.fillStyle = '#ffd43b';
  c.font = 'bold 15px sans-serif';
  c.fillText(MS_minute(st) + "'", 556, 27);                             // 加速時計
  RS_emblem(c, 28, 21, 0);
  RS_emblem(c, 932, 21, 1);
  const p = st.players[st.active];                                      // チームHUD直下の操作選手体力バー
  c.fillStyle = '#20242e'; c.fillRect(MC_CX - 70, 46, 140, 5);
  c.fillStyle = p.stamina > 55 ? '#51cf66' : (p.stamina > 25 ? '#fcc419' : '#ff4a3a');
  c.fillRect(MC_CX - 70, 46, 140 * (p.stamina / 100), 5);
  if (st.input.charge > 0) {                                            // シュートチャージ（足元ゲージは 08 の円弧が赤く満ちる）
    c.fillStyle = 'rgba(255,74,58,0.9)';
    c.fillRect(MC_CX - 70, 53, 140 * (st.input.charge / 34), 3);
  }
  c.fillStyle = 'rgba(8,10,16,0.62)';                                   // 最下部 操作チートシート
  c.fillRect(0, 522, MC_W, 18);
  c.fillStyle = '#cfd6e4';
  c.font = '11px sans-serif';
  c.fillText('[WASD] Move   [Shift] Sprint   [X] Pass   [Z] Shoot   [Q] Switch', MC_CX, 535);
}
function GM_goalBanner(c, st) {
  const fi = st.freezeInfo;
  if (!fi) return;
  const t = Math.min(1, st.phaseTick / 8);
  c.save();
  c.globalAlpha = t;
  c.translate(MC_CX, 92);
  c.scale(0.8 + t * 0.2, 0.8 + t * 0.2);
  c.fillStyle = 'rgba(10,12,20,0.82)';
  RS_rr(c, -250, -34, 500, 68, 10);
  c.strokeStyle = MC_TCOL[fi.team]; c.lineWidth = 3;
  if (c.roundRect) { c.beginPath(); c.roundRect(-250, -34, 500, 68, 10); c.stroke(); }
  c.textAlign = 'center';
  c.fillStyle = '#ffffff';
  c.font = 'bold 52px sans-serif';
  c.fillText('GOAL!!', 0, 12);
  c.fillStyle = MC_TCOL[fi.team];
  c.font = 'bold 18px sans-serif';
  c.fillText((fi.team === 0 ? 'RED' : 'BLUE') + ' No.' + fi.num + "   " + fi.min + "'", 0, 30);
  c.restore();
}
function GM_fullTime(c, st) {
  const sa = MS_score(st.goals, 0), sb = MS_score(st.goals, 1);
  c.fillStyle = 'rgba(4,6,10,0.78)';
  c.fillRect(0, 0, MC_W, MC_H);
  c.fillStyle = '#141826';
  RS_rr(c, MC_CX - 230, 130, 460, 250, 12);
  c.textAlign = 'center';
  c.fillStyle = '#ffd43b';
  c.font = 'bold 44px sans-serif';
  c.fillText('FULL TIME', MC_CX, 190);
  c.fillStyle = '#ffffff';
  c.font = 'bold 30px sans-serif';
  c.fillText('RED ' + sa + ' \u2013 ' + sb + ' BLUE', MC_CX, 240);
  if (sa === sb) {
    c.fillStyle = '#cfd6e4';
    c.font = 'bold 20px sans-serif';
    c.fillText('DRAW', MC_CX, 275);
  }
  const ts = MS_topScorer(st.goals);                                    // 得点王は goals 配列から導出
  if (ts) {
    c.fillStyle = MC_TCOL[ts.team];
    c.font = 'bold 18px sans-serif';
    c.fillText('TOP SCORER  ' + (ts.team === 0 ? 'RED' : 'BLUE') + ' No.' + ts.num + ' (' + ts.goals + ' GOALS)', MC_CX, 320);
  }
  c.fillStyle = '#8a93a6';
  c.font = '12px sans-serif';
  c.fillText('Sideline Nine \u2014 5v5 \u00b7 90 min in 90 s', MC_CX, 356);
}
requestAnimationFrame(GM_frame);
