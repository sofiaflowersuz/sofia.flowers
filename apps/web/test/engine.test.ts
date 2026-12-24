import { BIRD_X, GAME_PASS_OBSTACLES, minGameDuration, OBSTACLE_WIDTH } from '@sofia/shared';
import { expect, it } from 'vitest';
import { BIRD_RADIUS, Engine, GAP } from '../src/game/engine';

const STEP = 1 / 120;

/** A careful player: flaps when the bird sinks low in the gap ahead. */
function fly(engine: Engine, target: number): number {
  let time = 0;
  while (!engine.crashed && engine.passed < target && time < 300) {
    const next = engine.obstacles.find((o) => o.x + OBSTACLE_WIDTH > BIRD_X - BIRD_RADIUS)!;
    if (engine.y > next.gapY + GAP / 2 - BIRD_RADIUS - 28 && engine.velocity > -120) engine.flap();
    engine.step(STEP);
    time += STEP;
  }
  return time * 1000;
}

function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

it('AC-13: a careful player can always pass, and is never too fast for the server', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const engine = new Engine(seeded(seed));
    const elapsed = fly(engine, 40);
    expect(engine.passed, `seed ${seed}`).toBeGreaterThanOrEqual(40);
    expect(elapsed).toBeGreaterThanOrEqual(minGameDuration(engine.passed) * 0.99);
  }
});

it('doing nothing, or only flapping, never earns points', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const idle = new Engine(seeded(seed));
    const frantic = new Engine(seeded(seed));
    for (let i = 0; i < 6000; i++) {
      idle.step(STEP);
      frantic.flap();
      frantic.step(STEP);
    }
    expect(idle.crashed && frantic.crashed).toBe(true);
    expect(Math.max(idle.passed, frantic.passed)).toBeLessThan(GAME_PASS_OBSTACLES);
  }
});
