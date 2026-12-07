// 02_match_state.js — 試合状態機械（KICKOFF/PLAYING/GOAL_FREEZE/FULL_TIME）と goals 配列からのスコア・得点王導出
const MS_KICKOFF = 'KICKOFF', MS_PLAYING = 'PLAYING', MS_FREEZE = 'GOAL_FREEZE', MS_FULL = 'FULL_TIME';
function MS_createState(seed) {
  const st = {
    tick: 0, seed: (seed | 0), phase: MS_KICKOFF, phaseTick: 70, playTicks: 0,
    goals: [], freezeInfo: null, frozen: false, active: 4, shot: null, sd: null,
    ball: { x: MC_CX, y: MC_CY, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, holder: -1, lastKicker: -1,
            passFlag: 0, guideFrom: -1, guideTo: -1, guideFlag: 0, hot: 0, scrape: 0, hist: [] }
  };
  st.players = AI_makePlayers(st);
  st.fx = HN_createFx();
  st.input = IK_createInput();
  return st;
}
function MS_minute(st) { return Math.min(MC_MATCH_MIN, Math.floor(st.playTicks / MC_MIN_TICKS)); }
function MS_score(goals, team) { let n = 0; for (const g of goals) if (g.team === team) n++; return n; }
// 得点王は goals 配列から必ず導出（直書き禁止）。最多者が同数なら最小背番号を安定選択。
function MS_topScorer(goals) {
  const tally = {};
  for (const g of goals) { const k = g.team + ':' + g.num; tally[k] = (tally[k] || 0) + 1; }
  let best = null, bn = 0;
  for (const k in tally) {
    const parts = k.split(':'), team = +parts[0], num = +parts[1];
    if (tally[k] > bn || (tally[k] === bn && best && num < best.num)) best = { team: team, num: num, goals: tally[k] };
    if (tally[k] > bn) bn = tally[k];
  }
  return best;
}
function MS_setKickoff(st, kickTeam) {
  AI_resetPositions(st);
  const b = st.ball;
  b.x = MC_CX; b.y = MC_CY; b.z = 0; b.vx = b.vy = b.vz = 0;
  b.holder = -1; b.lastKicker = -1; b.passFlag = 0; b.guideFlag = 0; b.hot = 0; b.scrape = 0;
  b.hist.length = 0;
  st.phase = MS_KICKOFF; st.phaseTick = 70;
  b.holder = kickTeam === 0 ? 4 : 9;   // ケアはFWへ
  b.lastKicker = b.holder;
}
function MS_onGoal(st, team, num) {
  const m = MS_minute(st);
  st.goals.push({ min: m, team: team, num: num });
  st.freezeInfo = { team: team, num: num, min: m };
  st.phase = MS_FREEZE; st.phaseTick = 0;
}
function MS_update(st) {
  if (st.phase === MS_KICKOFF) {
    st.phaseTick--;
    if (st.phaseTick <= 0) st.phase = MS_PLAYING;
  } else if (st.phase === MS_PLAYING) {
    st.playTicks++;
    if (MS_minute(st) >= MC_MATCH_MIN && st.ball.holder < 0) st.phase = MS_FULL;
  } else if (st.phase === MS_FREEZE) {
    st.phaseTick++;
    // 紙吹雪: update 内でだけ生成（render で生成しない）。hash2d のみで決定的に。
    if (st.freezeInfo && st.phaseTick % 2 === 0) {
      for (let i = 0; i < 3; i++) {
        const hx = HN_hash2d(st.seed, st.tick * 7 + i, st.tick);
        const hy = HN_hash2d(st.seed, st.tick * 13 + i, st.tick ^ 0x5a);
        const x = 40 + hx * 880, y = 46 + hy * 30;
        const col = (i % 2 === 0) ? MC_TCOL[st.freezeInfo.team] : '#ffd43b';
        HN_spawn(st.fx, x, y, (hx - 0.5) * 1.2, 0.8 + hy * 1.4, 90 + ((hx * 60) | 0), col, 3 + ((hy * 3) | 0), 0.012);
      }
    }
    if (st.phaseTick >= MC_FREEZE) MS_setKickoff(st, st.freezeInfo ? 1 - st.freezeInfo.team : 0);
  }
}
