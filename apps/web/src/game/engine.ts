import { BIRD_X, FIRST_OBSTACLE_X, OBSTACLE_SPACING, OBSTACLE_WIDTH, speedFor, WORLD } from '@sofia/shared';

export const GROUND_Y = WORLD.height - 36;
export const BIRD_RADIUS = 14;
export const GAP = 172;

const GRAVITY = 1050;
const FLAP = -335;
const EDGE = 60;
const MAX_SHIFT = 110;

export interface Obstacle {
  x: number;
  gapY: number;
  passed: boolean;
}

/** The game's rules with no drawing in them. Time is in seconds, distance in world units. */
export class Engine {
  y = WORLD.height * 0.42;
  velocity = 0;
  passed = 0;
  distance = 0;
  crashed = false;
  obstacles: Obstacle[] = [];

  constructor(private readonly random: () => number = Math.random) {
    for (let x = FIRST_OBSTACLE_X; x <= FIRST_OBSTACLE_X + OBSTACLE_SPACING * 2; x += OBSTACLE_SPACING) this.add(x);
  }

  flap(): void {
    if (!this.crashed) this.velocity = FLAP;
  }

  step(dt: number): void {
    if (this.crashed) return;
    this.velocity += GRAVITY * dt;
    this.y = Math.max(BIRD_RADIUS, this.y + this.velocity * dt);

    const move = speedFor(this.passed) * dt;
    this.distance += move;
    for (const obstacle of this.obstacles) {
      obstacle.x -= move;
      if (!obstacle.passed && obstacle.x + OBSTACLE_WIDTH < BIRD_X) {
        obstacle.passed = true;
        this.passed++;
      }
    }
    if (this.obstacles[0]!.x < -OBSTACLE_WIDTH * 2) {
      this.obstacles.shift();
      this.add(this.obstacles.at(-1)!.x + OBSTACLE_SPACING);
    }
    this.crashed = this.y + BIRD_RADIUS >= GROUND_Y || this.obstacles.some((o) => this.touches(o));
  }

  private add(x: number): void {
    const min = EDGE + GAP / 2;
    const max = GROUND_Y - EDGE - GAP / 2;
    const previous = this.obstacles.at(-1)?.gapY ?? this.y;
    const target = previous + (this.random() * 2 - 1) * MAX_SHIFT;
    this.obstacles.push({ x, gapY: Math.min(max, Math.max(min, target)), passed: false });
  }

  private touches({ x, gapY }: Obstacle): boolean {
    // Slightly smaller than drawn, so a near miss feels like a miss.
    const r = BIRD_RADIUS - 3;
    if (BIRD_X + r < x || BIRD_X - r > x + OBSTACLE_WIDTH) return false;
    return this.y - r < gapY - GAP / 2 || this.y + r > gapY + GAP / 2;
  }
}
