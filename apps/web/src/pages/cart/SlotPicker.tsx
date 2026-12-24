import { availableDates, defaultSlot, endOptions, isValidSlot, type Slot, startOptions } from '@sofia/shared';
import { useEffect, useMemo, useState } from 'react';
import { updateDraft } from '../../lib/draft';
import { useI18n } from '../../lib/i18n';
import { Field } from '../../ui/parts';

/** The chosen slot while it is still possible, otherwise the nearest one. Rechecked as time passes. */
export function useSlot(chosen: Slot | null): { slot: Slot; now: Date } {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const slot = useMemo(() => (chosen && isValidSlot(chosen, now) ? chosen : defaultSlot(now)), [chosen, now]);
  return { slot, now };
}

export function SlotPicker({ slot, now }: { slot: Slot; now: Date }) {
  const { t, day } = useI18n();
  const dates = availableDates(now);
  const today = new Date(now.getTime() + 5 * 3_600_000).toISOString().slice(0, 10);
  const tomorrow = new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10);

  function change(next: Partial<Slot>) {
    const merged = { ...slot, ...next };
    const starts = startOptions(merged.date, now);
    if (!starts.includes(merged.start)) merged.start = starts[0]!;
    const ends = endOptions(merged.date, merged.start, now);
    if (!ends.includes(merged.end)) merged.end = ends[Math.min(3, ends.length - 1)]!;
    updateDraft({ slot: merged });
  }

  const label = (date: string) =>
    date === today ? `${t.cart.today}, ${day(date)}` : date === tomorrow ? `${t.cart.tomorrow}, ${day(date)}` : day(date);

  return (
    <div className="slot">
      <Field label={t.cart.day}>
        {(props) => (
          <select {...props} value={slot.date} onChange={(e) => change({ date: e.target.value })}>
            {dates.map((date) => <option key={date} value={date}>{label(date)}</option>)}
          </select>
        )}
      </Field>
      <Field label={t.cart.from}>
        {(props) => (
          <select {...props} value={slot.start} onChange={(e) => change({ start: e.target.value })}>
            {startOptions(slot.date, now).map((time) => <option key={time}>{time}</option>)}
          </select>
        )}
      </Field>
      <Field label={t.cart.to}>
        {(props) => (
          <select {...props} value={slot.end} onChange={(e) => change({ end: e.target.value })}>
            {endOptions(slot.date, slot.start, now).map((time) => <option key={time} value={time}>{time === '24:00' ? '00:00' : time}</option>)}
          </select>
        )}
      </Field>
    </div>
  );
}
