// 06_hash_noise.js — hash2d 純関数（擬似乱数の唯一源泉）と紙吹雪・砂埃パーティクルのリングバッファ（update で生成し render では作らない）
function HN_hash2d(seed, id, t) {
  let h = (Math.imul((seed | 0) ^ 0x9e3779b9, (id | 0) | 1) + Math.imul(((t | 0) + 0x1234567) | 0, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return h / 4294967296;
}
function HN_createFx() {
  const parts = [];
  for (let i = 0; i < 220; i++) parts.push({ life: 0, x: 0, y: 0, vx: 0, vy: 0, max: 1, color: '#fff', size: 2, grav: 0 });
  return { parts: parts, head: 0 };
}
function HN_spawn(fx, x, y, vx, vy, life, color, size, grav) {
  const p = fx.parts[fx.head];
  fx.head = (fx.head + 1) % fx.parts.length;
  p.x = x; p.y = y; p.vx = vx; p.vy = vy;
  p.life = life; p.max = life; p.color = color; p.size = size; p.grav = grav || 0;
}
function HN_updateFx(fx) {
  for (const p of fx.parts) {
    if (p.life <= 0) continue;
    p.x += p.vx; p.y += p.vy; p.vy += p.grav;
    p.life--;
  }
}
function HN_drawFx(ctx, fx) {
  for (const p of fx.parts) {
    if (p.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.5));
    ctx.fillStyle = p.color;
    const s = p.size * (0.4 + 0.6 * p.life / p.max);
    ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
}
