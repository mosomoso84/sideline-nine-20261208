// 09_shot_director.js — ?shot= パース・場面初期セットアップ（開始局面だけ台本）・決定論入力注入・述語待ち→freeze→__shotDone
function SD_parse() {
  const q = new URLSearchParams(location.search);
  return { id: q.get('shot'), seed: parseInt(q.get('seed') || '7', 10) || 7 };
}
function SD_setup(st, id) {
  if (!id) return;
  st.shot = id;
  const T = st.tick;
  if (id === 'cover') {
    // RED 2-1 BLUE・79'。パス直後のグラウンダー弧 + 受け手ガイド + プレス2人 + スプリント砂埃。
    st.goals = [{ min: 23, team: 0, num: 11 }, { min: 40, team: 1, num: 9 }, { min: 71, team: 0, num: 11 }];
    st.playTicks = 79 * MC_MIN_TICKS + 20;
    AI_resetPositions(st);
    const h = st.players[3], r = st.players[4];                       // RED No.10 保持 → No.11 へ
    h.x = 596; h.y = 322; h.facing = -0.55;
    r.x = 706; r.y = 262;
    st.ball.holder = 3; st.ball.lastKicker = 3; st.active = 4;
    st.players[8].x = 652; st.players[8].y = 302;                     // BLUE プレス
    st.players[9].x = 764; st.players[9].y = 214;                     // BLUE カバー
    IK_dispatch(st, T + 2, 'd', true);                                // 受け手（アクティブ）がスプリント
    IK_dispatch(st, T + 2, 'shift', true);
    st.phase = MS_PLAYING; st.phaseTick = 0;
    st.sd = { pred: function (s) { return s.tick >= T + 15 && s.ball.holder === -1 && s.ball.passFlag > 0; }, wait: 6,
              direct: { t: T + 6, from: 3, to: 4, done: false } };   // パス直後の飛行フレームで凍結（弧+受け手ガイドが主役）
  } else if (id === 'shot') {
    // ロブ（ペナルティエリア外・頂点付近で凍結）。スコアは 67' 時点で 1-1（このロブが 71' の 2-1 になる手前）。
    st.goals = [{ min: 23, team: 0, num: 11 }, { min: 40, team: 1, num: 9 }];
    st.playTicks = 67 * MC_MIN_TICKS;
    AI_resetPositions(st);
    const f = st.players[4];
    f.x = 758; f.y = 252; f.facing = 0;                                // PA（x>=794）外からのロブ
    st.ball.holder = 4; st.ball.lastKicker = 4; st.active = 4;
    IK_dispatch(st, T + 3, 'z', true);                                 // チャージ開始
    IK_dispatch(st, T + 26, 'z', false);                               // 約23tick分ためて放つ
    st.phase = MS_PLAYING; st.phaseTick = 0;
    const gk = st.players[5];
    st.sd = { pred: function (s) { return gk.diving > 0 && s.ball.z > 24 && Math.abs(s.ball.vz) < 1.6; }, wait: 2 };
  } else if (id === 'goal') {
    // GOAL_FREEZE 直後。観客ウェーブ + 旗 + 紙吹雪 + ネット凹み + GOAL バナー。
    st.goals = [{ min: 23, team: 0, num: 11 }, { min: 40, team: 1, num: 9 }, { min: 71, team: 0, num: 11 }];
    st.playTicks = 71 * MC_MIN_TICKS;
    AI_resetPositions(st);
    st.phase = MS_FREEZE; st.phaseTick = 12;
    st.freezeInfo = { team: 0, num: 11, min: 71 };
    const b = st.ball;
    b.holder = -1; b.x = MC_PR + 10; b.y = 300; b.z = 0;
    b.vx = 0; b.vy = 0; b.vz = 0; b.hist.length = 0;
    st.sd = { pred: function (s) { return s.phaseTick >= 46; }, wait: 2 };
  } else if (id === 'fulltime') {
    // FULL TIME 画面。goals 配列と整合したスコア（RED 2-1）と得点王（No.11・2点）。
    st.goals = [{ min: 23, team: 0, num: 11 }, { min: 40, team: 1, num: 9 }, { min: 71, team: 0, num: 11 }];
    st.playTicks = MC_MATCH_MIN * MC_MIN_TICKS;
    AI_resetPositions(st);
    st.phase = MS_FULL;
    st.ball.holder = -1;
    st.sd = { pred: function (s) { return s.tick >= T + 30; }, wait: 2 };
  } else {
    st.shot = null;
  }
}
// freeze は「update を止める」だけ。述語が成立した tick で frozen=true、以降 render のみ。
function SD_update(st) {
  if (!st.shot || !st.sd) return;
  if (st.frozen) {
    st.freezeHold = (st.freezeHold || 0) + 1;
    if (st.freezeHold >= st.sd.wait && !window.__shotDone) window.__shotDone = true;
    return;
  }
  if (st.sd.direct && !st.sd.direct.done && st.tick >= st.sd.direct.t) {
    BP_pass(st, st.sd.direct.from, st.sd.direct.to);
    st.sd.direct.done = true;
  }
  if (st.sd.pred(st)) { st.frozen = true; st.freezeHold = 0; }
}
