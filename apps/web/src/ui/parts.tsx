import { normalizePhone } from '@sofia/shared';
import { type ReactNode, useId } from 'react';
import { useI18n } from '../lib/i18n';

export function Skeleton({ count, className }: { count: number; className: string }) {
  const { t } = useI18n();
  return (
    <div className={`${className}-list`} role="status">
      <span className="sr-only">{t.common.loading}</span>
      {Array.from({ length: count }, (_, i) => <div key={i} className={`skeleton ${className}`} />)}
    </div>
  );
}

export function Notice({ title, text, icon, children }: { title: string; text?: string; icon?: ReactNode; children?: ReactNode }) {
  return (
    <div className="notice">
      {icon && <div className="notice-icon" aria-hidden="true">{icon}</div>}
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export function LoadFailed({ error, retry }: { error: unknown; retry: () => void }) {
  const { t, error: message } = useI18n();
  return (
    <div className="load-failed" role="alert">
      <p>{message(error)}</p>
      <button type="button" className="button secondary" onClick={retry}>{t.common.retry}</button>
    </div>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true; required?: true }) => ReactNode;
}

export function Field({ label, hint, error, optional, children }: FieldProps) {
  const { t } = useI18n();
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional && <span className="optional"> ({t.common.optional})</span>}
      </label>
      {children({
        id,
        'aria-describedby': note ? `${id}-note` : undefined,
        'aria-invalid': error ? true : undefined,
        required: optional === false ? true : undefined,
      })}
      {note && <p id={`${id}-note`} className={error ? 'field-error' : 'field-hint'}>{note}</p>}
    </div>
  );
}

/** Holds the nine digits after +998. The prefix is always shown, so it cannot be mistyped. */
export function PhoneInput({ value, onChange, ...rest }: { value: string; onChange: (digits: string) => void } & Record<string, unknown>) {
  const shown = [value.slice(0, 2), value.slice(2, 5), value.slice(5, 7), value.slice(7, 9)].filter(Boolean).join(' ');
  return (
    <div className="phone">
      <span aria-hidden="true">+998</span>
      <input
        {...rest}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="90 123 45 67"
        value={shown}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '');
          onChange((digits.length > 9 && digits.startsWith('998') ? digits.slice(3) : digits).slice(0, 9));
        }}
      />
    </div>
  );
}

export const phoneDigits = (phone: string | null) => phone?.replace(/^\+998/, '') ?? '';
export const fullPhone = (digits: string) => normalizePhone(digits) ?? '';
