import { describe, expect, it } from 'vitest';
import {
  availableDates, defaultSlot, deliveryFee, endOptions, gameReward, inPriceRange, isValidSlot, minGameDuration,
  nextStatus, normalizePhone, pointsFor, startOptions, tashkentNow,
} from '../src/index.js';

/** Tashkent is UTC+5. */
const at = (time: string) => new Date(`2026-12-24T${time}:00+05:00`);

describe('pricing', () => {
  it('AC-3: points are 10 percent of the price', () => {
    expect(pointsFor(990_000)).toBe(99_000);
    expect(pointsFor(300_000)).toBe(30_000);
  });

  it('AC-5: courier is free only above 600 000, express is always 45 000', () => {
    expect(deliveryFee(600_000, 'delivery', 'courier')).toBe(25_000);
    expect(deliveryFee(600_001, 'delivery', 'courier')).toBe(0);
    expect(deliveryFee(990_000, 'delivery', 'express')).toBe(45_000);
    expect(deliveryFee(300_000, 'pickup', 'express')).toBe(0);
  });

  it('AC-2: price ranges', () => {
    const prices = [300_000, 500_000, 750_000, 1_000_000, 1_250_000];
    const matching = (id: 'all' | 'low' | 'mid' | 'high') => prices.filter((p) => inPriceRange(p, id));
    expect(matching('all')).toEqual(prices);
    expect(matching('low')).toEqual([300_000, 500_000]);
    expect(matching('mid')).toEqual([500_000, 750_000, 1_000_000]);
    expect(matching('high')).toEqual([1_250_000]);
  });
});

describe('phone (AC-8)', () => {
  it.each(['+998901234567', '+998 90 123-45-67', '998901234567', '901234567'])('accepts %s', (input) => {
    expect(normalizePhone(input)).toBe('+998901234567');
  });
  it.each(['', '12345', '+79001234567', '+99890123456', '+9989012345678', 'abc901234567'])('rejects %s', (input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe('time slots', () => {
  it('uses the Tashkent day even when UTC is still yesterday', () => {
    expect(tashkentNow(new Date('2026-12-23T19:30:00Z'))).toEqual({ date: '2026-12-24', minutes: 30 });
  });
  it('offers the full day before opening', () => {
    expect(startOptions('2026-12-24', at('08:00'))[0]).toBe('10:00');
    expect(endOptions('2026-12-24', '23:30', at('08:00'))).toEqual(['24:00']);
  });
  it('hides hours that have passed today', () => {
    expect(startOptions('2026-12-24', at('15:10'))[0]).toBe('15:30');
    expect(isValidSlot({ date: '2026-12-24', start: '12:00', end: '13:00' }, at('15:10'))).toBe(false);
  });
  it('moves to tomorrow when today is over', () => {
    expect(availableDates(at('23:45'))[0]).toBe('2026-12-25');
    expect(defaultSlot(at('23:45'))).toEqual({ date: '2026-12-25', start: '10:00', end: '12:00' });
  });
  it('always proposes a valid slot', () => {
    for (let hour = 0; hour < 24; hour++) {
      for (const minute of ['00', '01', '29', '30', '31', '59']) {
        const now = at(`${String(hour).padStart(2, '0')}:${minute}`);
        expect(isValidSlot(defaultSlot(now), now)).toBe(true);
      }
    }
  });
  it.each([
    { date: '2026-12-25', start: '09:00', end: '11:00' },
    { date: '2026-12-25', start: '12:00', end: '12:00' },
    { date: '2026-12-25', start: '12:10', end: '13:00' },
    { date: '2026-12-23', start: '12:00', end: '13:00' },
    { date: '2027-12-25', start: '12:00', end: '13:00' },
    { date: 'nonsense', start: '', end: '' },
  ])('rejects %o', (slot) => expect(isValidSlot(slot, at('12:00'))).toBe(false));
});

describe('game (AC-13)', () => {
  it('pays from 4 obstacles and stops at the cap', () => {
    expect(gameReward(3, 0)).toBe(0);
    expect(gameReward(4, 0)).toBe(1_000);
    expect(gameReward(50, 0)).toBe(1_000);
    expect(gameReward(4, 24_000)).toBe(1_000);
    expect(gameReward(4, 25_000)).toBe(0);
  });
  it('needs real time to pass obstacles', () => {
    expect(minGameDuration(0)).toBe(0);
    expect(minGameDuration(4)).toBeGreaterThan(5_000);
    expect(minGameDuration(10)).toBeGreaterThan(minGameDuration(9));
  });
});

it('order status only moves forward and pickup skips the road', () => {
  expect(nextStatus('preparing', 'delivery')).toBe('on_the_way');
  expect(nextStatus('preparing', 'pickup')).toBe('delivered');
  expect(nextStatus('delivered', 'delivery')).toBeNull();
});
