export const GAME_PASS_OBSTACLES = 4;
export const GAME_REWARD = 1_000;
export const GAME_POINTS_CAP = 25_000;
export const OBSTACLES_PER_LEVEL = 5;

/** Game world units. The canvas scales them to the screen. */
export const WORLD = { width: 360, height: 540 } as const;
export const OBSTACLE_SPACING = 210;
export const FIRST_OBSTACLE_X = 460;
export const BIRD_X = 90;
export const OBSTACLE_WIDTH = 58;

const BASE_SPEED = 125;
const SPEED_PER_LEVEL = 16;
const MAX_SPEED = 230;

export function levelFor(passed: number): number {
  return Math.floor(passed / OBSTACLES_PER_LEVEL) + 1;
}

/** World units per second. */
export function speedFor(passed: number): number {
  return Math.min(BASE_SPEED + (levelFor(passed) - 1) * SPEED_PER_LEVEL, MAX_SPEED);
}

/** The shortest honest time, in ms, in which this many obstacles can be passed. */
export function minGameDuration(passed: number): number {
  if (passed <= 0) return 0;
  let seconds = (FIRST_OBSTACLE_X + OBSTACLE_WIDTH - BIRD_X) / speedFor(0);
  for (let i = 1; i < passed; i++) seconds += OBSTACLE_SPACING / speedFor(i);
  return seconds * 1000;
}

export function gameReward(passed: number, alreadyEarned: number): number {
  if (passed < GAME_PASS_OBSTACLES) return 0;
  return Math.max(0, Math.min(GAME_REWARD, GAME_POINTS_CAP - alreadyEarned));
}
