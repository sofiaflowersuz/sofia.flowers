import { CircleCheck, Flower2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useSession } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { readLastOrder } from '../lib/lastOrder';
import { Notice } from '../ui/parts';

export function DonePage() {
  const { t, money, points, day, name } = useI18n();
  const user = useSession().data?.user;
  const [order] = useState(readLastOrder);
  if (!order) {
    return (
      <div className="wrap page">
        <Notice title={t.done.none} icon={<Flower2 />}><Link className="button" to="/gullar">{t.common.toCatalog}</Link></Notice>
      </div>
    );
  }
  const end = order.slotEnd === '24:00' ? '00:00' : order.slotEnd;
  return (
    <div className="wrap page">
      <section className="done sheet">
        <CircleCheck className="done-icon" aria-hidden="true" />
        <h1>{t.done.title}</h1>
        <p className="done-number">{t.done.number} № {order.number}</p>
        <p>{t.done.text}</p>
        <dl>
          {order.items.map((item) => (
            <div key={item.productId}><dt>{name(item)} × {item.quantity}</dt><dd>{money(item.price * item.quantity)}</dd></div>
          ))}
          <div><dt>{t.done.when}</dt><dd>{day(order.slotDate)}, {order.slotStart} – {end}</dd></div>
          <div><dt>{t.done.where}</dt><dd>{order.fulfillment === 'pickup' ? t.done.shop : order.address}</dd></div>
          <div className="summary-total"><dt>{t.done.due}</dt><dd>{order.amountDue === 0 ? t.done.paidByPoints : `${money(order.amountDue)}, ${t.done.cash}`}</dd></div>
        </dl>
        {order.pointsEarned > 0 && <p className="summary-earn">{t.done.points}: <strong>+{points(order.pointsEarned)}</strong></p>}
        <div className="button-row">
          <Link className="button" to="/gullar">{t.common.toCatalog}</Link>
          {user && <Link className="button secondary" to="/kabinet">{t.done.mine}</Link>}
        </div>
      </section>
    </div>
  );
}
