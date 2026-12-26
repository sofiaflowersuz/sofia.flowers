import { inPriceRange, PRICE_RANGES, type PriceRangeId, type Product, type ProductCategory } from '@sofia/shared';
import { ArrowRight, Banknote, Flower2, Gift, Heart, Mail, Phone, Tag, Truck, WifiOff, X, Zap } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useProducts } from '../lib/api';
import { useFavourites } from '../lib/favourites';
import { groupDigits, useI18n } from '../lib/i18n';
import { SHOP } from '../lib/shop';
import { Notice, Skeleton } from '../ui/parts';
import { ProductCard } from '../ui/ProductCard';

const KINDS: { id: ProductCategory; image: string }[] = [
  { id: 'bouquet', image: 'shabnam-pushti-buket' },
  { id: 'roses', image: 'fuksiya-atirgul-dasta' },
  { id: 'basket', image: 'qishki-yoqut-savat' },
  { id: 'box', image: 'liliya-xrizantema-quti' },
];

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
  return <ul className="grid">{shown.map((p, i) => <ProductCard key={p.id} product={p} eager={i < 3} />)}</ul>;
}

function Hero() {
  const { t } = useI18n();
  return (
    <section className="hero">
      <div className="wrap hero-row">
        <div className="hero-text">
          <p className="eyebrow">{t.home.eyebrow}</p>
          <h1>{t.home.title}</h1>
          <p className="hero-lead">{t.home.lead}</p>
          <a className="button" href="#gullar">{t.home.choose}<ArrowRight aria-hidden="true" /></a>
          <ul className="hero-perks">
            <li><Zap aria-hidden="true" />{t.home.fast}</li>
            <li><Truck aria-hidden="true" />{t.home.freeCourier}</li>
            <li><Gift aria-hidden="true" />{t.home.bonus}</li>
          </ul>
        </div>
        <div className="hero-art" aria-hidden="true">
          <img src="/hero.webp" alt="" width="1180" height="1040" fetchPriority="high" />
          <p className="hero-tag">{t.home.tag}<Heart /></p>
          <p className="script hero-script">{t.home.note}</p>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const { t } = useI18n();
  const [range, setRange] = useState<PriceRangeId>('all');
  const [kind, setKind] = useState<ProductCategory | null>(null);
  const [lovedOnly, setLovedOnly] = useState(false);
  const loved = useFavourites();
  const catalogue = useRef<HTMLElement>(null);
  const label = (id: PriceRangeId, min: number, max: number) =>
    id === 'all' ? t.catalog.all : id === 'high' ? t.catalog.high : `${groupDigits(min)} – ${groupDigits(max)}`;

  function showKind(id: ProductCategory) {
    setKind(id);
    setRange('all');
    setLovedOnly(false);
    catalogue.current?.scrollIntoView();
  }
  function showAll() {
    setKind(null);
    setRange('all');
    setLovedOnly(false);
  }

  return (
    <>
      <Hero />
      <section className="wrap kinds">
        <div className="section-head">
          <p className="eyebrow">{t.home.kindsEyebrow}</p>
          <h2>{t.home.kinds}</h2>
          <Heart className="divider" aria-hidden="true" />
        </div>
        <ul className="kind-list">
          {KINDS.map(({ id, image }) => (
            <li key={id}>
              <button type="button" className="kind" onClick={() => showKind(id)}>
                <img src={`/bouquets/${image}.webp`} alt="" width="840" height="840" loading="lazy" />
                <span>{t.home[id]}<ArrowRight aria-hidden="true" /></span>
              </button>
            </li>
          ))}
          <li>
            <Link className="kind" to="/aksiya">
              <img src="/bouquets/gigant-gortenziya-atirgul.webp" alt="" width="840" height="840" loading="lazy" />
              <span>{t.nav.sale}<ArrowRight aria-hidden="true" /></span>
            </Link>
          </li>
          <li>
            <Link className="kind kind-play" to="/bepul">
              <strong className="script" aria-hidden="true">+1 000</strong>
              <span>{t.home.play}<ArrowRight aria-hidden="true" /></span>
            </Link>
          </li>
        </ul>
      </section>

      <section ref={catalogue} id="gullar" className="catalogue">
        <div className="wrap catalogue-row">
          <div className="catalogue-head">
            <p className="eyebrow">{t.home.today}</p>
            <h2>{kind ? t.home[kind] : t.catalog.title}</h2>
            <p>{t.catalog.lead}</p>
            <div className="filters" role="group" aria-label={t.catalog.filter}>
              {kind && (
                <button type="button" className="filter-kind" aria-label={`${t.home.clear}: ${t.home[kind]}`} onClick={() => setKind(null)}>
                  {t.home[kind]}<X aria-hidden="true" />
                </button>
              )}
              {PRICE_RANGES.map(({ id, min, max }) => (
                <button key={id} type="button" aria-pressed={range === id} onClick={() => setRange(id)}>{label(id, min, max)}</button>
              ))}
              {(loved.length > 0 || lovedOnly) && (
                <button type="button" aria-pressed={lovedOnly} onClick={() => setLovedOnly(!lovedOnly)}><Heart aria-hidden="true" />{t.home.favourites}</button>
              )}
            </div>
          </div>
          <ProductGrid
            filter={(p) => p.onHome && inPriceRange(p.price, range) && (!kind || p.category === kind) && (!lovedOnly || loved.includes(p.id))}
            empty={
              <Notice title={t.catalog.empty} text={t.catalog.emptyText} icon={<Flower2 />}>
                <button type="button" className="button" onClick={showAll}>{t.catalog.showAll}</button>
              </Notice>
            }
          />
        </div>
      </section>

      <section className="story">
        <div className="story-photo"><p className="script">{t.home.story}<Heart aria-hidden="true" /></p></div>
        <div className="story-panel">
          <h2>{t.home.expressTitle}</h2>
          <p>{t.home.expressText}</p>
          <a className="button white" href="#gullar">{t.home.order}<ArrowRight aria-hidden="true" /></a>
        </div>
      </section>

      <ul className="wrap perks">
        <li><Mail aria-hidden="true" /><div><strong>{t.home.cardTitle}</strong><p>{t.home.cardText}</p></div></li>
        <li><Gift aria-hidden="true" /><div><strong>{t.home.surpriseTitle}</strong><p>{t.home.surpriseText}</p></div></li>
        <li><Banknote aria-hidden="true" /><div><strong>{t.home.cashTitle}</strong><p>{t.home.cashText}</p></div></li>
        <li><Phone aria-hidden="true" /><div><strong>{t.home.callTitle}</strong><p><a href={`tel:${SHOP.phone}`}>{SHOP.phoneText}</a></p></div></li>
      </ul>
    </>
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
      <div className="sale-grid">
        <ProductGrid
          filter={(p) => p.onSale}
          empty={<Notice title={t.catalog.saleEmpty} text={t.catalog.saleEmptyText} icon={<Tag />} />}
        />
      </div>
    </div>
  );
}
