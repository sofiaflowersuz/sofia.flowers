import { inPriceRange, MAX_QUANTITY, PRICE_RANGES, type PriceRangeId, type Product } from '@sofia/shared';
import { Flower2, Gift, Minus, Plus, Tag, WifiOff } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useProducts } from '../lib/api';
import { addToCart, setQuantity, useCart } from '../lib/cart';
import { groupDigits, useI18n } from '../lib/i18n';
import { Notice, Skeleton } from '../ui/parts';

function ProductCard({ product, eager }: { product: Product; eager: boolean }) {
  const { t, money, points, name } = useI18n();
  const quantity = useCart()[product.id] ?? 0;
  const title = name(product);
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  return (
    <li className="card">
      <div className="card-photo">
        <img src={product.image} alt={title} width="800" height="1000" loading={eager ? 'eager' : 'lazy'} />
        {discount > 0 && <span className="discount">−{discount}%</span>}
      </div>
      <div className="card-body">
        <h2>{title}</h2>
        <p className="card-price">
          {product.oldPrice && (
            <del><span className="sr-only">{t.catalog.oldPrice}: </span>{money(product.oldPrice)}</del>
          )}
          <strong>{product.oldPrice && <span className="sr-only">{t.catalog.newPrice}: </span>}{money(product.price)}</strong>
        </p>
        <p className="points-pill"><Gift aria-hidden="true" />+{points(product.points)}</p>
        {quantity === 0 ? (
          <button type="button" className="button card-add" aria-label={`${t.catalog.add}: ${title}`} onClick={() => addToCart(product.id)}>
            <Plus aria-hidden="true" />{t.catalog.add}
          </button>
        ) : (
          <div className="stepper card-stepper" role="group" aria-label={`${t.cart.quantity}: ${title}`}>
            <button type="button" aria-label={t.cart.less} onClick={() => setQuantity(product.id, quantity - 1)}><Minus aria-hidden="true" /></button>
            <span aria-live="polite">{quantity}</span>
            <button type="button" aria-label={t.cart.more} disabled={quantity >= MAX_QUANTITY} onClick={() => addToCart(product.id)}><Plus aria-hidden="true" /></button>
          </div>
        )}
      </div>
    </li>
  );
}

function ProductGrid({ filter, empty }: { filter: (product: Product) => boolean; empty: ReactNode }) {
  const { t } = useI18n();
  const products = useProducts();
  if (products.isPending) return <Skeleton count={6} className="card-skeleton" />;
  if (!products.data) {
    return (
      <Notice title={t.catalog.failed} text={t.catalog.failedText} icon={<WifiOff />}>
        <button type="button" className="button" onClick={() => void products.refetch()}>{t.common.retry}</button>
      </Notice>
    );
  }
  const shown = products.data.filter(filter);
  if (shown.length === 0) return empty;
  return <ul className="grid">{shown.map((p, i) => <ProductCard key={p.id} product={p} eager={i < 4} />)}</ul>;
}

export function HomePage() {
  const { t } = useI18n();
  const [range, setRange] = useState<PriceRangeId>('all');
  const label = (id: PriceRangeId, min: number, max: number) =>
    id === 'all' ? t.catalog.all : id === 'high' ? t.catalog.high : `${groupDigits(min)} – ${groupDigits(max)}`;
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t.catalog.title}</h1>
        <p>{t.catalog.lead}</p>
      </div>
      <div className="filters" role="group" aria-label={t.catalog.filter}>
        {PRICE_RANGES.map(({ id, min, max }) => (
          <button key={id} type="button" aria-pressed={range === id} onClick={() => setRange(id)}>{label(id, min, max)}</button>
        ))}
      </div>
      <ProductGrid
        filter={(p) => p.onHome && inPriceRange(p.price, range)}
        empty={
          <Notice title={t.catalog.empty} text={t.catalog.emptyText} icon={<Flower2 />}>
            <button type="button" className="button" onClick={() => setRange('all')}>{t.catalog.showAll}</button>
          </Notice>
        }
      />
    </div>
  );
}

export function SalePage() {
  const { t } = useI18n();
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t.catalog.saleTitle}</h1>
        <p>{t.catalog.saleLead}</p>
      </div>
      <ProductGrid
        filter={(p) => p.onSale}
        empty={<Notice title={t.catalog.saleEmpty} text={t.catalog.saleEmptyText} icon={<Tag />} />}
      />
    </div>
  );
}
