import { BIRD_X, OBSTACLE_WIDTH, WORLD } from '@sofia/shared';
import { type Engine, GAP, GROUND_Y } from './engine';

type Ctx = CanvasRenderingContext2D;
const { width: W, height: H } = WORLD;

const BLOOMS = [
  { petal: '#e4578f', core: '#ffd98a' },
  { petal: '#ffffff', core: '#f0a32e' },
  { petal: '#c2275f', core: '#ffc7d9' },
];

function flower(ctx: Ctx, x: number, y: number, size: number, kind: number): void {
  const { petal, core } = BLOOMS[kind % BLOOMS.length]!;
  ctx.fillStyle = petal;
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + kind;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * size * 0.55, y + Math.sin(angle) * size * 0.55, size * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.36, 0, Math.PI * 2);
  ctx.fill();
}

/** One flowering column. `edge` is the end facing the gap, `far` the end off screen. */
function column(ctx: Ctx, x: number, edge: number, far: number, seed: number): void {
  const top = Math.min(edge, far);
  const height = Math.abs(far - edge);
  ctx.fillStyle = '#2f6b4a';
  ctx.beginPath();
  ctx.roundRect(x + 6, top, OBSTACLE_WIDTH - 12, height, 10);
  ctx.fill();
  ctx.fillStyle = '#3f8a60';
  ctx.fillRect(x + 14, top + 6, 7, Math.max(0, height - 12));

  const direction = far > edge ? 1 : -1;
  for (let d = 52, i = 0; d < height - 10; d += 44, i++) {
    const side = i % 2 ? x + 10 : x + OBSTACLE_WIDTH - 10;
    ctx.fillStyle = '#4fa173';
    ctx.beginPath();
    ctx.ellipse(side, edge + direction * d, 12, 6, i % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
    ctx.fill();
    flower(ctx, x + OBSTACLE_WIDTH / 2, edge + direction * (d + 14), 11, seed + i);
  }
  const y = edge + direction * 13;
  flower(ctx, x + 11, y + direction * 3, 14, seed);
  flower(ctx, x + OBSTACLE_WIDTH - 11, y + direction * 3, 14, seed + 1);
  flower(ctx, x + OBSTACLE_WIDTH / 2, y, 16, seed + 2);
}

function bird(ctx: Ctx, engine: Engine, flying: boolean, time: number): void {
  ctx.save();
  ctx.translate(BIRD_X, engine.y + (flying ? 0 : Math.sin(time * 3) * 6));
  ctx.rotate(flying ? Math.max(-0.45, Math.min(0.9, engine.velocity / 600)) : 0);
  ctx.fillStyle = '#e8b04a';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-25, -7);
  ctx.lineTo(-23, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.ellipse(4, 5, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  const wing = Math.sin(time * (flying && engine.velocity < 0 ? 38 : 12)) * 0.6;
  ctx.save();
  ctx.translate(-3, 0);
  ctx.rotate(wing);
  ctx.fillStyle = '#e8953a';
  ctx.beginPath();
  ctx.ellipse(-5, 1, 10, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e4578f';
  ctx.beginPath();
  ctx.moveTo(15, -3);
  ctx.lineTo(25, 1);
  ctx.lineTo(15, 5);
  ctx.fill();
  ctx.fillStyle = '#1c3a30';
  ctx.beginPath();
  ctx.arc(8, -4, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function draw(ctx: Ctx, engine: Engine, flying: boolean, time: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#fdf1f4');
  sky.addColorStop(0.6, '#fbdde6');
  sky.addColorStop(1, '#f6c3d1');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgb(255 255 255 / 0.95)';
  ctx.beginPath();
  ctx.arc(W - 78, 92, 30, 0, Math.PI * 2);
  ctx.fill();

  // Hills and drifting petals move slower than the flowers, which gives the scene depth.
  for (const [speed, base, color] of [[0.15, 92, '#cfe0d6'], [0.32, 58, '#a9c8b8']] as const) {
    ctx.fillStyle = color;
    const shift = (engine.distance * speed) % 180;
    for (let x = -shift - 90; x < W + 180; x += 180) {
      ctx.beginPath();
      ctx.ellipse(x + 90, GROUND_Y + 14, 125, base, 0, Math.PI, 0);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgb(200 64 106 / 0.35)';
  for (let i = 0; i < 12; i++) {
    const x = W - ((engine.distance * 0.5 + time * 12 + i * 71) % (W + 20)) + 10;
    ctx.beginPath();
    ctx.ellipse(x, (i * 97 + Math.sin(time + i) * 14 + 40) % GROUND_Y, 4, 2.2, i + time * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const obstacle of engine.obstacles) {
    const seed = Math.round(obstacle.gapY);
    column(ctx, obstacle.x, obstacle.gapY - GAP / 2, -20, seed);
    column(ctx, obstacle.x, obstacle.gapY + GAP / 2, H, seed + 1);
  }

  ctx.fillStyle = '#2f6b4a';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#4fa173';
  const shift = engine.distance % 18;
  for (let x = -shift; x < W + 18; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 1);
    ctx.lineTo(x + 6, GROUND_Y - 7);
    ctx.lineTo(x + 12, GROUND_Y + 1);
    ctx.fill();
  }

  bird(ctx, engine, flying, time);
}
