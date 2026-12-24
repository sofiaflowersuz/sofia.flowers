import { Flower2 } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router';
import { useI18n } from './lib/i18n';
import { AccountPage } from './pages/Account';
import { HomePage, SalePage } from './pages/Catalog';
import { CartPage } from './pages/cart/Cart';
import { DonePage } from './pages/Done';
import { Layout } from './ui/Layout';
import { Notice, Skeleton } from './ui/parts';

const GamePage = lazy(() => import('./pages/Game'));
const AdminPage = lazy(() => import('./pages/admin/Admin'));

function NotFound() {
  const { t } = useI18n();
  return (
    <div className="wrap page">
      <Notice title={t.common.notFound} text={t.common.notFoundText} icon={<Flower2 />}>
        <Link className="button" to="/">{t.common.toCatalog}</Link>
      </Notice>
    </div>
  );
}

export function App() {
  const waiting = <div className="wrap page"><Skeleton count={2} className="row" /></div>;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="aksiya" element={<SalePage />} />
        <Route path="bepul" element={<Suspense fallback={waiting}><GamePage /></Suspense>} />
        <Route path="savat" element={<CartPage />} />
        <Route path="buyurtma" element={<DonePage />} />
        <Route path="kabinet" element={<AccountPage />} />
        <Route path="admin" element={<Suspense fallback={waiting}><AdminPage /></Suspense>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
