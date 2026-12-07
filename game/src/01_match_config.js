// 01_match_config.js — 960×540 全レイアウト定数・色・ギア比（90分=実時間90秒）を全ファイルへ供給
const MC_W = 960, MC_H = 540;
const MC_HUD_B = 42;                                   // HUD 下端
const MC_STAND_T0 = 42, MC_STAND_T1 = 82;              // 上段観客スタンド
const MC_STAND_B0 = 494, MC_STAND_B1 = 534;            // 下段観客スタンド
const MC_WALL = 32;                                    // 左右壁（広告ボード）幅
const MC_PL = 56, MC_PR = 904, MC_PT = 88, MC_PB = 488; // ピッチ領域 x56..904 / y88..488
const MC_CX = 480, MC_CY = 288;                        // センター
const MC_MOUTH_T = 240, MC_MOUTH_B = 336;              // ゴール口（高さ96）
const MC_NET_D = 24, MC_POST_TOP = -14;                // ネット外側奥行き / ポスト上端（地面からの画面上さ）
const MC_PEN_D = 110, MC_PEN_H = 220;                  // ペナルティエリア（幅110×高さ220）
const MC_GA_D = 37, MC_GA_H = 100;                     // ゴールエリア（標準比率）
const MC_CIRCLE_R = 56;                                // センターサークル半径
const MC_GRASS_A = '#2b6e35', MC_GRASS_B = '#26632f';  // 芝縦ストライプ 13 分割
const MC_LINE = 'rgba(255,255,255,0.88)';              // 白線
const MC_TCOL = ['#e03131', '#3b5bdb'];                // ユニフォーム RED / BLUE
const MC_TCOL_D = ['#7c1a1a', '#1c2f6e'];              // 縁取り（暗色）
const MC_GKCOL = ['#2f9e44', '#e8590c'];               // GK 左=緑 / 右=橙
const MC_SKIN = '#eabf94';
const MC_MIN_TICKS = 60;                               // 1試合分 = 実時間1秒 = 60tick
const MC_MATCH_MIN = 90;                               // 試合時間（分）
const MC_FREEZE = 90;                                  // GOAL_FREEZE の長さ（tick）
const MC_NUMS = [[1, 2, 8, 10, 11], [1, 3, 5, 7, 9]];  // 背番号（先頭=GK、idx は team*5+i）
// アンカー正規化座標 (fx,fy) を绝对ピッチ座標へ。team0=左側防守（右の敵ゴールへ攻める）
function MC_anchorX(team, fx) { return team === 0 ? MC_PL + fx * (MC_PR - MC_PL) : MC_PR - fx * (MC_PR - MC_PL); }
function MC_anchorY(fy) { return MC_PT + fy * (MC_PB - MC_PT); }
