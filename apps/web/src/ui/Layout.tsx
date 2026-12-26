import { CircleUserRound, Flower2, Gift, House, MapPin, Phone, ShoppingBasket, Tag } from 'lucide-react';
import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { countItems, useCart } from '../lib/cart';
import { toggleLang, useI18n } from '../lib/i18n';
import { SHOP } from '../lib/shop';

const tabs = [
  { to: '/', key: 'home', Icon: House },
  { to: '/gullar', key: 'flowers', Icon: Flower2 },
  { to: '/aksiya', key: 'sale', Icon: Tag },
  { to: '/bonuslar', key: 'bonus', Icon: Gift },
  { to: '/kabinet', key: 'account', Icon: CircleUserRound },
  { to: '/savat', key: 'cart', Icon: ShoppingBasket },
] as const;

export function Layout() {
  const { t, lang } = useI18n();
  const { pathname } = useLocation();
  const count = countItems(useCart());
  useEffect(() => {
    // The shop page has two addresses and scrolls between them itself.
    if (pathname === '/' || pathname === '/gullar') return;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <>
      <a className="skip" href="#main">{t.common.skip}</a>
      <header className="top">
        <div className="wrap top-row">
          <Link to="/" className="logo">
            <img src="/logo.svg" alt="SOFIA FLOWERS" width="132" height="54" />
          </Link>
          <nav className="tabs" aria-label={t.nav.label}>
            {tabs.map(({ to, key, Icon }) => (
              <NavLink key={to} to={to} end={to === '/'} className={`tab tab-${key}`}>
                <span className="tab-icon">
                  <Icon aria-hidden="true" />
                  {key === 'cart' && count > 0 && <span className="count" aria-hidden="true">{count}</span>}
                </span>
                <span>{t.nav[key]}</span>
              </NavLink>
            ))}
          </nav>
          <div className="top-actions">
            <Link to="/kabinet" className="round top-account" aria-label={t.nav.account}><CircleUserRound aria-hidden="true" /></Link>
            <Link to="/savat" className="round" aria-label={`${t.nav.cart}: ${count}`}>
              <ShoppingBasket aria-hidden="true" />
              {count > 0 && <span key={count} className="count">{count}</span>}
            </Link>
            <button type="button" className="round lang" onClick={toggleLang} aria-label={t.common.otherLanguage}>
              {lang === 'uz' ? 'RU' : 'UZ'}
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="foot">
        <div className="wrap foot-row">
          <img className="foot-logo" src="/logo.svg" alt="" width="150" height="61" />
          <div>
            <h2>{t.home.contact}</h2>
            <a href={`tel:${SHOP.phone}`}><Phone aria-hidden="true" />{SHOP.phoneText}</a>
            <p>{t.common.hours}</p>
          </div>
          <div>
            <h2>{t.home.shop}</h2>
            <a href={SHOP.map} target="_blank" rel="noreferrer">
              <MapPin aria-hidden="true" />{t.common.address}<span className="sr-only"> ({t.common.newTab})</span>
            </a>
            <p>{t.common.city}</p>
            <Link to="/maxfiylik">{t.common.privacy}</Link>
            <Link to="/admin">{t.admin.staffLink}</Link>
          </div>
          <div>
            <h2>{t.home.social}</h2>
            <a href={SHOP.instagram} target="_blank" rel="noreferrer">Instagram</a>
            <a href={SHOP.telegram} target="_blank" rel="noreferrer">Telegram</a>
          </div>
        </div>
      </footer>
    </>
  );
}
