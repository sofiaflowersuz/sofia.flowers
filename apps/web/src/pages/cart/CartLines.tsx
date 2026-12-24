import { MAX_QUANTITY } from '@sofia/shared';
import { Gift, Minus, Plus, Trash2 } from 'lucide-react';
import { setQuantity } from '../../lib/cart';
import { useI18n } from '../../lib/i18n';
import type { CartLine } from './Cart';

export function CartLines({ lines }: { lines: CartLine[] }) {
  const { t, money, points, name } = useI18n();
  return (
    <ul className="lines sheet">
      {lines.map(({ product, quantity }) => (
        <li key={product.id} className="line">
          <img src={product.image} alt="" width="88" height="110" />
          <div className="line-body">
            <h2>{name(product)}</h2>
            <p className="line-price">{money(product.price)}</p>
            <p className="points-pill small"><Gift aria-hidden="true" />+{points(product.points * quantity)}</p>
            <div className="line-actions">
              <div className="stepper" role="group" aria-label={`${t.cart.quantity}: ${name(product)}`}>
                <button type="button" aria-label={t.cart.less} disabled={quantity <= 1} onClick={() => setQuantity(product.id, quantity - 1)}><Minus aria-hidden="true" /></button>
                <span aria-live="polite">{quantity}</span>
                <button type="button" aria-label={t.cart.more} disabled={quantity >= MAX_QUANTITY} onClick={() => setQuantity(product.id, quantity + 1)}><Plus aria-hidden="true" /></button>
              </div>
              <button type="button" className="icon-button" aria-label={`${t.cart.remove}: ${name(product)}`} onClick={() => setQuantity(product.id, 0)}>
                <Trash2 aria-hidden="true" />
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
