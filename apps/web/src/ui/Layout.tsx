import { CircleUserRound, Flower2, Gift, MapPin, Phone, ShoppingBag, Tag } from 'lucide-react';
import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { countItems, useCart } from '../lib/cart';
import { toggleLang, useI18n } from '../lib/i18n';
import { SHOP } from '../lib/shop';

const tabs = [
  { to: '/', key: 'flowers', Icon: Flower2 },
  { to: '/aksiya', key: 'sale', Icon: Tag },
  { to: '/bepul', key: 'free', Icon: Gift },
  { to: '/savat', key: 'cart', Icon: ShoppingBag },
  { to: '/kabinet', key: 'account', Icon: CircleUserRound },
] as const;

export function Layout() {
  const { t, lang } = useI18n();
  const { pathname } = useLocation();
  const count = countItems(useCart());
  useEffect(() => {
    window.scrollTo(0, 0);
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
              <NavLink key={to} to={to} end={to === '/'} className={key === 'free' ? 'tab tab-free' : 'tab'}>
                <span className="tab-icon">
                  <Icon aria-hidden="true" />
                  {key === 'cart' && count > 0 && <span className="tab-count" aria-hidden="true">{count}</span>}
                </span>
                <span>{t.nav[key]}</span>
              </NavLink>
            ))}
          </nav>
          <div className="top-actions">
            <button type="button" className="lang" onClick={toggleLang} aria-label={t.common.otherLanguage}>
              {lang === 'uz' ? 'RU' : 'UZ'}
            </button>
            <Link to="/savat" className="bag" aria-label={`${t.nav.cart}: ${count}`}>
              <ShoppingBag aria-hidden="true" />
              <span key={count} className="bag-count">{count}</span>
            </Link>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="foot">
        <div className="wrap foot-row">
          <p>{t.common.hours}</p>
          <a href={`tel:${SHOP.phone}`}><Phone aria-hidden="true" />{SHOP.phoneText}</a>
          <a href={SHOP.map} target="_blank" rel="noreferrer">
            <MapPin aria-hidden="true" />{t.common.address}<span className="sr-only"> ({t.common.newTab})</span>
          </a>
          <a href={SHOP.instagram} target="_blank" rel="noreferrer">Instagram</a>
          <a href={SHOP.telegram} target="_blank" rel="noreferrer">Telegram</a>
        </div>
      </footer>
    </>
  );
}
