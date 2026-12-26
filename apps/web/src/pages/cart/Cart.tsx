import { deliveryFee, type CreateOrderInput, type Product } from '@sofia/shared';
import { useMutation } from '@tanstack/react-query';
import { ShoppingBasket } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, ApiError, queryClient, useProducts, useSession } from '../../lib/api';
import { clearCart, setQuantity, useCart } from '../../lib/cart';
import { finishDraft, updateDraft, useDraft } from '../../lib/draft';
import { useI18n } from '../../lib/i18n';
import { saveLastOrder } from '../../lib/lastOrder';
import { fullPhone, LoadFailed, Notice, phoneDigits, Skeleton } from '../../ui/parts';
import { CartLines } from './CartLines';
import { BuyerSection, DeliverySection, type FormErrors, PaymentSection } from './CheckoutForm';
import { useSlot } from './SlotPicker';

export interface CartLine {
  product: Product;
  quantity: number;
}

export function CartPage() {
  const { t } = useI18n();
  const cart = useCart();
  const products = useProducts();
  const [removed, setRemoved] = useState(false);

  // Flowers that are no longer sold leave the cart, and the customer is told.
  useEffect(() => {
    const gone = products.data && Object.keys(cart).filter((id) => !products.data.some((p) => p.id === id));
    if (!gone?.length) return;
    gone.forEach((id) => setQuantity(id, 0));
    setRemoved(true);
  }, [cart, products.data]);

  const lines = useMemo<CartLine[]>(
    () => (products.data ?? []).filter((p) => cart[p.id]).map((product) => ({ product, quantity: cart[product.id]! })),
    [cart, products.data],
  );

  return (
    <div className="wrap page">
      <div className="page-head"><h1>{t.cart.title}</h1></div>
      {removed && <p className="banner" role="status">{t.cart.removed}</p>}
      {Object.keys(cart).length === 0 ? (
        <Notice title={t.cart.empty} text={t.cart.emptyText} icon={<ShoppingBasket />}>
          <Link className="button" to="/gullar">{t.common.toCatalog}</Link>
        </Notice>
      ) : products.isPending ? (
        <Skeleton count={3} className="row" />
      ) : !products.data ? (
        <LoadFailed error={products.error} retry={() => void products.refetch()} />
      ) : (
        <Checkout lines={lines} />
      )}
    </div>
  );
}

function Checkout({ lines }: { lines: CartLine[] }) {
  const { t, money, points, error: message } = useI18n();
  const draft = useDraft();
  const navigate = useNavigate();
  const user = useSession().data?.user ?? null;
  const { slot, now } = useSlot(draft.slot);
  const [checked, setChecked] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const attempt = useRef({ content: '', key: '' });

  // Fill in what the account already knows, without touching anything typed here.
  useEffect(() => {
    if (!user) return;
    if (!draft.name && user.name) updateDraft({ name: user.name });
    if (!draft.phone && user.phone) updateDraft({ phone: phoneDigits(user.phone) });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the account loads
  }, [user?.id]);

  const delivery = draft.fulfillment === 'delivery';
  const subtotal = lines.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
  const earned = lines.reduce((sum, { product, quantity }) => sum + product.points * quantity, 0);
  const fee = deliveryFee(subtotal, draft.fulfillment, draft.deliveryMethod);
  const total = subtotal + fee;
  const maxPoints = Math.min(user?.points ?? 0, total);
  const pointsToUse = draft.usePoints ? Math.min(draft.pointsAmount === '' ? maxPoints : Number(draft.pointsAmount), maxPoints) : 0;
  const amountDue = total - pointsToUse;

  const errors: FormErrors = {
    district: delivery && !draft.district ? t.cart.errDistrict : undefined,
    address: delivery && !draft.address.trim() ? t.cart.errAddress : undefined,
    phone: fullPhone(draft.phone) ? undefined : t.cart.errPhone,
    recipientPhone: draft.isGift && !fullPhone(draft.recipientPhone) ? t.cart.errPhone : undefined,
  };
  const valid = Object.values(errors).every((error) => !error);

  const order = useMutation({
    mutationFn: (input: CreateOrderInput) => api.createOrder(input),
    onSuccess: (placed) => {
      saveLastOrder(placed);
      clearCart();
      finishDraft();
      void queryClient.invalidateQueries({ queryKey: ['session'] });
      void queryClient.invalidateQueries({ queryKey: ['mine'] });
      void navigate('/buyurtma');
    },
    onError: (error) => {
      const code = error instanceof ApiError ? error.code : '';
      if (code === 'price_changed' || code === 'product_unavailable') void queryClient.invalidateQueries({ queryKey: ['products'] });
      if (code === 'not_enough_points' || code === 'sign_in_required') void queryClient.invalidateQueries({ queryKey: ['session'] });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (!valid) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const content: Omit<CreateOrderInput, 'idempotencyKey'> = {
      items: lines.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      fulfillment: draft.fulfillment,
      deliveryMethod: draft.deliveryMethod,
      slot,
      ...(delivery && { district: draft.district, address: draft.address.trim(), pin: draft.pin ?? undefined }),
      customerName: draft.name.trim() || undefined,
      phone: fullPhone(draft.phone),
      isGift: draft.isGift,
      ...(draft.isGift && {
        recipientName: draft.recipientName.trim() || undefined,
        recipientPhone: fullPhone(draft.recipientPhone),
      }),
      surprise: draft.isGift && draft.surprise,
      cardText: draft.cardText.trim() || undefined,
      pointsToUse,
      expectedAmountDue: amountDue,
    };
    // Pressing the button again after a lost answer repeats the same order instead of making a second one.
    const fingerprint = JSON.stringify(content);
    if (attempt.current.content !== fingerprint) attempt.current = { content: fingerprint, key: crypto.randomUUID() };
    order.mutate({ ...content, idempotencyKey: attempt.current.key });
  }

  return (
    <form ref={form} className="checkout" onSubmit={submit} noValidate>
      <div className="checkout-main">
        <CartLines lines={lines} />
        <DeliverySection draft={draft} errors={checked ? errors : {}} subtotal={subtotal} slot={slot} now={now} />
        <BuyerSection draft={draft} errors={checked ? errors : {}} />
        <PaymentSection draft={draft} user={user} maxPoints={maxPoints} pointsToUse={pointsToUse} amountDue={amountDue} />
      </div>
      <aside className="summary sheet">
        <dl>
          <div><dt>{t.cart.subtotal}</dt><dd>{money(subtotal)}</dd></div>
          <div><dt>{t.cart.deliveryRow}</dt><dd>{fee === 0 ? t.cart.free : money(fee)}</dd></div>
          {pointsToUse > 0 && <div><dt>{t.cart.pointsRow}</dt><dd>−{money(pointsToUse)}</dd></div>}
          <div className="summary-total"><dt>{t.cart.total}</dt><dd>{money(amountDue)}</dd></div>
        </dl>
        {user && <p className="summary-earn">{t.cart.earn}: <strong>+{points(earned)}</strong></p>}
        {checked && !valid && <p className="form-error" role="alert">{t.cart.fix}</p>}
        {order.isError && <p className="form-error" role="alert">{message(order.error)}</p>}
        <button type="submit" className="button confirm" disabled={order.isPending || lines.length === 0}>
          {order.isPending ? t.cart.sending : `${t.cart.confirm} · ${money(amountDue)}`}
        </button>
        <p className="summary-note">{t.cart.finalNote}</p>
      </aside>
    </form>
  );
}
