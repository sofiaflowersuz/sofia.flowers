import type { Product, ProductCategory } from '@sofia/shared';
import { ArrowRight, Banknote, Flower2, Gift, Heart, Mail, Phone, Tag, Truck, WifiOff, X, Zap } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useProducts } from '../lib/api';
import { useFavourites } from '../lib/favourites';
import { useI18n } from '../lib/i18n';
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
  return <ul className="grid">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</ul>;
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
          <Link className="button" to="/gullar">{t.home.choose}<ArrowRight aria-hidden="true" /></Link>
          <ul className="hero-perks">
            <li><Zap aria-hidden="true" />{t.home.fast}</li>
            <li><Truck aria-hidden="true" />{t.home.freeCourier}</li>
            <li><Gift aria-hidden="true" />{t.home.bonus}</li>
          </ul>
        </div>
        <div className="hero-art" aria-hidden="true">
          <img src="/hero-boutique.webp" alt="" width="1127" height="1336" fetchPriority="high" />
        </div>
      </div>
    </section>
  );
}

function Home() {
  const { t } = useI18n();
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
              <Link className="kind" to={`/gullar?turi=${id}`}>
                <img src={`/bouquets/${image}.webp`} alt="" width="840" height="840" loading="lazy" />
                <span>{t.home[id]}<ArrowRight aria-hidden="true" /></span>
              </Link>
            </li>
          ))}
          <li>
            <Link className="kind" to="/aksiya">
              <img src="/bouquets/gigant-gortenziya-atirgul.webp" alt="" width="840" height="840" loading="lazy" />
              <span>{t.nav.sale}<ArrowRight aria-hidden="true" /></span>
            </Link>
          </li>
          <li>
            <Link className="kind kind-play" to="/bonuslar">
              <strong className="script" aria-hidden="true">+1 000</strong>
              <span>{t.home.play}<ArrowRight aria-hidden="true" /></span>
            </Link>
          </li>
        </ul>
      </section>
    </>
  );
}

/** The shop photo and the promises that close the page, below the flowers. */
function Closing() {
  const { t } = useI18n();
  return (
    <>
      <section className="story"><p className="script">{t.home.story}<Heart aria-hidden="true" /></p></section>

      <ul className="wrap perks">
        <li><Mail aria-hidden="true" /><div><strong>{t.home.cardTitle}</strong><p>{t.home.cardText}</p></div></li>
        <li><Gift aria-hidden="true" /><div><strong>{t.home.surpriseTitle}</strong><p>{t.home.surpriseText}</p></div></li>
        <li><Banknote aria-hidden="true" /><div><strong>{t.home.cashTitle}</strong><p>{t.home.cashText}</p></div></li>
        <li><Phone aria-hidden="true" /><div><strong>{t.home.callTitle}</strong><p><a href={`tel:${SHOP.phone}`}>{SHOP.phoneText}</a></p></div></li>
      </ul>
    </>
  );
}

/**
 * Home and Flowers are one long page. The address and the menu follow the scroll,
 * and opening either address scrolls to its part.
 */
export function ShopPage() {
  const { key, pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const flowers = useRef<HTMLElement>(null);
  const opened = useRef(false);
  /** While the page scrolls by itself, the parts it passes must not change the address. */
  const travelling = useRef(false);

  useEffect(() => {
    const first = !opened.current;
    opened.current = true;
    if (!first && (state as { scrolled?: boolean } | null)?.scrolled) return;
    travelling.current = true;
    const calm = first || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = calm ? 'instant' : 'smooth';
    if (pathname === '/gullar') flowers.current!.scrollIntoView({ behavior });
    else window.scrollTo({ top: 0, behavior });
    const timer = setTimeout(() => (travelling.current = false), calm ? 100 : 1200);
    return () => clearTimeout(timer);
    // `key` changes with every click on a link, also one to the address already open.
  }, [key]);

  useEffect(() => {
    let frame = 0;
    function follow() {
      frame = 0;
      if (travelling.current) return;
      const part = flowers.current!.getBoundingClientRect().top < window.innerHeight * 0.4 ? '/gullar' : '/';
      if (part !== pathname) void navigate({ pathname: part, search }, { replace: true, state: { scrolled: true } });
    }
    const onScroll = () => (frame ||= requestAnimationFrame(follow));
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pathname, search, navigate]);

  return (
    <>
      <Home />
      <section ref={flowers} className="catalogue"><Flowers /></section>
      <Closing />
    </>
  );
}

function Flowers() {
  const { t } = useI18n();
  // The kind is in the address, so the tiles above can link to it and Back works.
  const [params, setParams] = useSearchParams();
  const kind = KINDS.find(({ id }) => id === params.get('turi'))?.id ?? null;
  const [lovedOnly, setLovedOnly] = useState(false);
  const loved = useFavourites();
  const clearKind = () => setParams({}, { replace: true });

  function showAll() {
    clearKind();
    setLovedOnly(false);
  }

  return (
    <div className="wide">
      <div className="section-head">
        <p className="eyebrow">{t.home.today}</p>
        <h2>{kind ? t.home[kind] : t.catalog.title}</h2>
        <Heart className="divider" aria-hidden="true" />
      </div>
      {(kind || loved.length > 0 || lovedOnly) && (
        <div className="filters" role="group" aria-label={t.catalog.filter}>
          {kind && (
            <button type="button" className="filter-kind" aria-label={`${t.home.clear}: ${t.home[kind]}`} onClick={clearKind}>
              {t.home[kind]}<X aria-hidden="true" />
            </button>
          )}
          {(loved.length > 0 || lovedOnly) && (
            <button type="button" aria-pressed={lovedOnly} onClick={() => setLovedOnly(!lovedOnly)}><Heart aria-hidden="true" />{t.home.favourites}</button>
          )}
        </div>
      )}
      <ProductGrid
        filter={(p) => (p.onHome || p.onSale) && (!kind || p.category === kind) && (!lovedOnly || loved.includes(p.id))}
        empty={
          <Notice title={t.catalog.empty} text={t.catalog.emptyText} icon={<Flower2 />}>
            <button type="button" className="button" onClick={showAll}>{t.catalog.showAll}</button>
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
      <div className="sale-grid">
        <ProductGrid
          filter={(p) => p.onSale}
          empty={<Notice title={t.catalog.saleEmpty} text={t.catalog.saleEmptyText} icon={<Tag />} />}
        />
      </div>
    </div>
  );
}
