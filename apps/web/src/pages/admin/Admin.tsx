import { ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useSession } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { signInUrl } from '../../lib/referral';
import { LoadFailed, Notice, Skeleton } from '../../ui/parts';
import { AdminCustomers } from './Customers';
import { AdminOrders } from './Orders';

/** The server checks the role on every request; this only decides what to show. */
export default function AdminPage() {
  const { t } = useI18n();
  const session = useSession();
  const [tab, setTab] = useState<'orders' | 'customers'>('orders');
  if (session.isPending) return <div className="wrap page"><Skeleton count={3} className="row" /></div>;
  if (!session.data) return <div className="wrap page"><LoadFailed error={session.error} retry={() => void session.refetch()} /></div>;
  if (!session.data.user?.isAdmin) {
    return (
      <div className="wrap page">
        <Notice title={t.admin.denied} icon={<ShieldAlert />}>
          {!session.data.user && session.data.googleEnabled
            ? <a className="button" href={signInUrl('/admin')}>{t.account.google}</a>
            : <Link className="button" to="/kabinet">{t.nav.account}</Link>}
        </Notice>
      </div>
    );
  }
  return (
    <div className="wrap page">
      <div className="page-head"><h1>{t.admin.title}</h1></div>
      <div className="filters" role="group" aria-label={t.admin.title}>
        {(['orders', 'customers'] as const).map((id) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{t.admin[id]}</button>
        ))}
      </div>
      {tab === 'orders' ? <AdminOrders /> : <AdminCustomers />}
    </div>
  );
}
