import { Flower2 } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router';
import { useI18n } from './lib/i18n';
import { AccountPage } from './pages/Account';
import { SalePage, ShopPage } from './pages/Catalog';
import { CartPage } from './pages/cart/Cart';
import { DonePage } from './pages/Done';
import { PrivacyPage } from './pages/Privacy';
import { Layout } from './ui/Layout';
import { Notice, Skeleton } from './ui/parts';

const BonusPage = lazy(() => import('./pages/Bonuses'));
const AdminPage = lazy(() => import('./pages/admin/Admin'));

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="wrap page">
      <Notice title={t.common.notFound} text={t.common.notFoundText} icon={<Flower2 />}>
        <Link className="button" to="/gullar">{t.common.toCatalog}</Link>
      </Notice>
    </div>
  );
}

export function App() {
  const waiting = <div className="wrap page"><Skeleton count={2} className="row" /></div>;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route element={<ShopPage />}>
          <Route index element={null} />
          <Route path="gullar" element={null} />
        </Route>
        <Route path="aksiya" element={<SalePage />} />
        <Route path="bonuslar" element={<Suspense fallback={waiting}><BonusPage /></Suspense>} />
        <Route path="bepul" element={<Navigate to="/bonuslar" replace />} />
        <Route path="savat" element={<CartPage />} />
        <Route path="buyurtma" element={<DonePage />} />
        <Route path="kabinet" element={<AccountPage />} />
        <Route path="maxfiylik" element={<PrivacyPage />} />
        <Route path="admin" element={<Suspense fallback={waiting}><AdminPage /></Suspense>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
