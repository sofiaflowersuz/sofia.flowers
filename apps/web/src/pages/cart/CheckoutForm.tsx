import { COURIER_FEE, DISTRICTS, EXPRESS_FEE, FREE_COURIER_ABOVE, type SessionUser, type Slot } from '@sofia/shared';
import { Banknote, Bike, Check, CreditCard, Gift, MapPin, Store, Truck, Zap } from 'lucide-react';
import { lazy, type ReactNode, Suspense, useState } from 'react';
import { Link } from 'react-router';
import { type Draft, updateDraft } from '../../lib/draft';
import { groupDigits, useI18n } from '../../lib/i18n';
import { SHOP } from '../../lib/shop';
import { Field, PhoneInput } from '../../ui/parts';
import { SlotPicker } from './SlotPicker';

const MapPicker = lazy(() => import('./MapPicker'));

export type FormErrors = Partial<Record<'district' | 'address' | 'phone' | 'recipientPhone', string | undefined>>;

interface ChoiceProps {
  name: string;
  checked: boolean;
  onChange?: () => void;
  icon: ReactNode;
  title: string;
  text?: string;
  price?: string;
  disabled?: boolean;
}

function Choice({ name, checked, onChange, icon, title, text, price, disabled }: ChoiceProps) {
  return (
    <label className="choice">
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={() => onChange?.()} />
      <span className="choice-icon" aria-hidden="true">{icon}</span>
      <span className="choice-text"><strong>{title}</strong>{text && <small>{text}</small>}</span>
      {price && <span className="choice-price">{price}</span>}
    </label>
  );
}

function Toggle({ checked, onChange, title, text }: { checked: boolean; onChange: (on: boolean) => void; title: string; text?: string }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span><strong>{title}</strong>{text && <small>{text}</small>}</span>
    </label>
  );
}

export function DeliverySection({ draft, errors, subtotal, slot, now }: { draft: Draft; errors: FormErrors; subtotal: number; slot: Slot; now: Date }) {
  const { t, lang, money } = useI18n();
  const [mapOpen, setMapOpen] = useState(false);
  const delivery = draft.fulfillment === 'delivery';
  return (
    <>
      <fieldset className="sheet">
        <legend>{t.cart.how}</legend>
        <div className="choices two">
          <Choice name="fulfillment" checked={delivery} onChange={() => updateDraft({ fulfillment: 'delivery' })} icon={<Truck />} title={t.cart.delivery} text={t.cart.deliveryHint} />
          <Choice name="fulfillment" checked={!delivery} onChange={() => updateDraft({ fulfillment: 'pickup' })} icon={<Store />} title={t.cart.pickup} text={t.cart.pickupHint} />
        </div>
        {!delivery && (
          <a className="text-link" href={SHOP.map} target="_blank" rel="noreferrer">
            <MapPin aria-hidden="true" />{t.cart.openMap}<span className="sr-only"> ({t.common.newTab})</span>
          </a>
        )}
      </fieldset>

      {delivery && (
        <fieldset className="sheet">
          <legend>{t.cart.method}</legend>
          <div className="choices">
            <Choice
              name="method" checked={draft.deliveryMethod === 'courier'} onChange={() => updateDraft({ deliveryMethod: 'courier' })} icon={<Bike />}
              title={t.cart.courier} text={`${t.cart.courierTime} · ${t.cart.freeFrom}`} price={subtotal > FREE_COURIER_ABOVE ? t.cart.free : money(COURIER_FEE)}
            />
            <Choice
              name="method" checked={draft.deliveryMethod === 'express'} onChange={() => updateDraft({ deliveryMethod: 'express' })} icon={<Zap />}
              title={t.cart.express} text={t.cart.expressTime} price={money(EXPRESS_FEE)}
            />
          </div>
        </fieldset>
      )}

      <fieldset className="sheet">
        <legend>{delivery ? t.cart.when : t.cart.pickupWhen}</legend>
        <SlotPicker slot={slot} now={now} />
      </fieldset>

      {delivery && (
        <fieldset className="sheet">
          <legend>{t.cart.where}</legend>
          <Field label={t.cart.district} error={errors.district} optional={false}>
            {(props) => (
              <select {...props} value={draft.district} onChange={(e) => updateDraft({ district: e.target.value })}>
                <option value="" disabled>{t.cart.chooseDistrict}</option>
                {DISTRICTS.map((d) => <option key={d.id} value={d.id}>{d[lang]}</option>)}
              </select>
            )}
          </Field>
          <Field label={t.cart.address} error={errors.address} optional={false}>
            {(props) => (
              <input {...props} type="text" autoComplete="street-address" maxLength={300} placeholder={t.cart.addressPlaceholder} value={draft.address} onChange={(e) => updateDraft({ address: e.target.value })} />
            )}
          </Field>
          <div className="map-bar">
            <button type="button" className="button secondary" aria-expanded={mapOpen} onClick={() => setMapOpen(!mapOpen)}>
              <MapPin aria-hidden="true" />{mapOpen ? t.cart.mapClose : t.cart.mapOpen}
            </button>
            {draft.pin && (
              <p className="pin-set">
                <Check aria-hidden="true" />{t.cart.pinSet}
                <button type="button" className="link-button" onClick={() => updateDraft({ pin: null })}>{t.cart.pinClear}</button>
              </p>
            )}
          </div>
          {mapOpen && (
            <Suspense fallback={<div className="skeleton map-box" />}>
              <MapPicker pin={draft.pin} onPick={(pin) => updateDraft({ pin })} />
            </Suspense>
          )}
        </fieldset>
      )}
    </>
  );
}

export function BuyerSection({ draft, errors }: { draft: Draft; errors: FormErrors }) {
  const { t } = useI18n();
  return (
    <fieldset className="sheet">
      <legend>{t.cart.who}</legend>
      <div className="pair">
        <Field label={t.cart.phone} hint={t.cart.phoneHint} error={errors.phone} optional={false}>
          {(props) => <PhoneInput {...props} value={draft.phone} onChange={(phone) => updateDraft({ phone })} />}
        </Field>
        <Field label={t.cart.name} optional>
          {(props) => <input {...props} type="text" autoComplete="name" maxLength={80} value={draft.name} onChange={(e) => updateDraft({ name: e.target.value })} />}
        </Field>
      </div>
      <Toggle checked={draft.isGift} onChange={(isGift) => updateDraft({ isGift })} title={t.cart.gift} />
      {draft.isGift && (
        <div className="gift">
          <div className="pair">
            <Field label={t.cart.recipientPhone} error={errors.recipientPhone} optional={false}>
              {(props) => <PhoneInput {...props} autoComplete="off" value={draft.recipientPhone} onChange={(recipientPhone) => updateDraft({ recipientPhone })} />}
            </Field>
            <Field label={t.cart.recipientName} optional>
              {(props) => <input {...props} type="text" autoComplete="off" maxLength={80} value={draft.recipientName} onChange={(e) => updateDraft({ recipientName: e.target.value })} />}
            </Field>
          </div>
          <Toggle checked={draft.surprise} onChange={(surprise) => updateDraft({ surprise })} title={t.cart.surprise} text={t.cart.surpriseHint} />
        </div>
      )}
      <Field label={t.cart.card} optional>
        {(props) => <textarea {...props} rows={3} maxLength={500} placeholder={t.cart.cardPlaceholder} value={draft.cardText} onChange={(e) => updateDraft({ cardText: e.target.value })} />}
      </Field>
    </fieldset>
  );
}

export function PaymentSection({ draft, user, maxPoints, pointsToUse, amountDue }: {
  draft: Draft; user: SessionUser | null; maxPoints: number; pointsToUse: number; amountDue: number;
}) {
  const { t, points } = useI18n();
  return (
    <fieldset className="sheet">
      <legend>{t.cart.payment}</legend>
      <div className="points-box">
        <Gift aria-hidden="true" />
        {!user ? (
          <p>{t.cart.pointsSignIn} <Link to="/kabinet">{t.cart.signIn}</Link></p>
        ) : (
          <div>
            <p>{t.cart.balance}: <strong>{points(user.points)}</strong></p>
            {user.points === 0 ? <p>{t.cart.noPoints}</p> : (
              <Toggle checked={draft.usePoints} onChange={(usePoints) => updateDraft({ usePoints, pointsAmount: '' })} title={t.cart.points} />
            )}
            {draft.usePoints && maxPoints > 0 && (
              <Field label={t.cart.amount}>
                {(props) => (
                  <input
                    {...props} type="text" inputMode="numeric" value={groupDigits(draft.pointsAmount === '' ? pointsToUse : Number(draft.pointsAmount))}
                    onChange={(e) => updateDraft({ pointsAmount: String(Math.min(Number(e.target.value.replace(/\D/g, '')), maxPoints)) })}
                  />
                )}
              </Field>
            )}
          </div>
        )}
      </div>
      {amountDue === 0 ? <p className="paid"><Check aria-hidden="true" />{t.cart.byPoints}</p> : (
        <div className="choices">
          <Choice name="payment" checked icon={<Banknote />} title={t.cart.cash} text={draft.fulfillment === 'delivery' ? t.cart.cashDelivery : t.cart.cashPickup} />
          <Choice name="payment" checked={false} disabled icon={<CreditCard />} title="Click / Payme" text={t.cart.soon} />
        </div>
      )}
    </fieldset>
  );
}
