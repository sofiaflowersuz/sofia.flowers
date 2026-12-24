import { type AdminOrder, DISTRICTS, nextStatus, ORDER_STATUSES, type OrderStatus } from '@sofia/shared';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight, Gift, MapPin, Package, Phone } from 'lucide-react';
import { useState } from 'react';
import { api, queryClient, useAdminOrders } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { LoadFailed, Notice, Skeleton } from '../../ui/parts';
import { StatusBadge } from '../Account';

export function AdminOrders() {
  const { t } = useI18n();
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const orders = useAdminOrders(status);
  const list = orders.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <>
      <div className="filters sub" role="group" aria-label={t.admin.orders}>
        {(['', ...ORDER_STATUSES] as const).map((id) => (
          <button key={id} type="button" aria-pressed={status === id} onClick={() => setStatus(id)}>{id ? t.status[id] : t.admin.all}</button>
        ))}
      </div>
      {orders.isPending ? <Skeleton count={3} className="row" />
        : orders.isError && !orders.data ? <LoadFailed error={orders.error} retry={() => void orders.refetch()} />
        : list.length === 0 ? <Notice title={t.admin.noOrders} icon={<Package />} />
        : <ul className="admin-list">{list.map((order) => <OrderCard key={order.id} order={order} />)}</ul>}
      {orders.hasNextPage && <button type="button" className="button light" disabled={orders.isFetchingNextPage} onClick={() => void orders.fetchNextPage()}>{t.common.more}</button>}
    </>
  );
}

function OrderCard({ order }: { order: AdminOrder }) {
  const { t, lang, money, points, day, name, error } = useI18n();
  const next = nextStatus(order.status, order.fulfillment);
  const advance = useMutation({
    mutationFn: (to: OrderStatus) => api.setStatus(order.id, to),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
  const district = DISTRICTS.find((d) => d.id === order.district);
  const nextLabel = next === 'delivered' && order.fulfillment === 'pickup' ? t.status.taken : next && t.status[next];
  return (
    <li className="admin-order sheet">
      <div className="admin-order-head">
        <h2>№ {order.number}</h2>
        <StatusBadge order={order} />
        <span className="admin-time">{day(order.slotDate)}, {order.slotStart} – {order.slotEnd === '24:00' ? '00:00' : order.slotEnd}</span>
      </div>
      <ul className="admin-items">{order.items.map((item) => <li key={item.productId}>{name(item)} × {item.quantity}</li>)}</ul>
      <dl>
        <div>
          <dt>{t.admin.customer}</dt>
          <dd>{order.customerName ?? '–'}{!order.hasAccount && ` (${t.admin.guest})`}<br /><a href={`tel:${order.phone}`}><Phone aria-hidden="true" />{order.phone}</a></dd>
        </div>
        {order.isGift && (
          <div>
            <dt>{t.admin.recipient}</dt>
            <dd>
              {order.recipientName ?? '–'}<br /><a href={`tel:${order.recipientPhone}`}><Phone aria-hidden="true" />{order.recipientPhone}</a>
              {order.surprise && <strong className="surprise"><Gift aria-hidden="true" />{t.admin.surprise}</strong>}
            </dd>
          </div>
        )}
        <div>
          <dt>{order.fulfillment === 'pickup' ? t.cart.pickup : order.deliveryMethod === 'express' ? t.cart.express : t.cart.courier}</dt>
          <dd>
            {district?.[lang]}{district && <br />}{order.address}
            {order.lat !== null && (
              <a href={`https://www.google.com/maps?q=${order.lat},${order.lng}`} target="_blank" rel="noreferrer">
                <MapPin aria-hidden="true" />{t.admin.map}<span className="sr-only"> ({t.common.newTab})</span>
              </a>
            )}
          </dd>
        </div>
        {order.cardText && <div><dt>{t.admin.card}</dt><dd className="card-text">{order.cardText}</dd></div>}
        <div>
          <dt>{t.cart.payment}</dt>
          <dd><strong>{order.paymentMethod === 'points' ? t.admin.payPoints : `${t.admin.payCash}: ${money(order.amountDue)}`}</strong>{order.pointsUsed > 0 && <><br />−{points(order.pointsUsed)}</>}</dd>
        </div>
      </dl>
      {advance.isError && <p className="form-error" role="alert">{error(advance.error)}</p>}
      {next && (
        <button
          type="button" className="button" disabled={advance.isPending}
          onClick={() => (next !== 'delivered' || window.confirm(t.admin.deliverConfirm)) && advance.mutate(next)}
        >
          <ArrowRight aria-hidden="true" /><span className="sr-only">{t.admin.next}: </span>{nextLabel}
        </button>
      )}
    </li>
  );
}
