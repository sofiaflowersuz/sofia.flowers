import { useMutation } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { api, queryClient, useSession } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { Field, LoadFailed, Skeleton } from '../../ui/parts';
import { AdminCustomers } from './Customers';
import { AdminOrders } from './Orders';
import { AdminProducts } from './Products';
import { AdminStaff } from './Staff';

/** The server checks the role on every request; this only decides what to show. */
export default function AdminPage() {
  const { t } = useI18n();
  const session = useSession();
  const [tab, setTab] = useState<'orders' | 'products' | 'customers' | 'staff'>('orders');
  const logout = useMutation({
    mutationFn: api.staffLogout,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['admin'] });
      return queryClient.invalidateQueries({ queryKey: ['session'] });
    },
  });
  if (session.isPending) return <div className="wrap page"><Skeleton count={3} className="row" /></div>;
  if (!session.data) return <div className="wrap page"><LoadFailed error={session.error} retry={() => void session.refetch()} /></div>;
  const admin = session.data.admin;
  if (!admin) return <StaffSignIn />;
  const tabs = admin.owner ? (['orders', 'products', 'customers', 'staff'] as const) : (['orders', 'products', 'customers'] as const);
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t.admin.title}</h1>
        <p>{admin.name}</p>
      </div>
      <div className="filters" role="group" aria-label={t.admin.title}>
        {tabs.map((id) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{t.admin[id]}</button>
        ))}
        {admin.staff && (
          <button type="button" className="filter-exit" disabled={logout.isPending} onClick={() => logout.mutate()}><LogOut aria-hidden="true" />{t.admin.exit}</button>
        )}
      </div>
      {tab === 'orders' ? <AdminOrders /> : tab === 'products' ? <AdminProducts /> : tab === 'customers' ? <AdminCustomers /> : <AdminStaff />}
    </div>
  );
}

function StaffSignIn() {
  const { t, error } = useI18n();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const signIn = useMutation({
    mutationFn: () => api.staffLogin(login, password),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['session'] }),
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    signIn.mutate();
  }
  return (
    <div className="wrap page">
      <div className="page-head"><h1>{t.admin.title}</h1></div>
      <form className="sheet staff-signin" onSubmit={submit}>
        <h2>{t.admin.signInTitle}</h2>
        <Field label={t.admin.login}>
          {(props) => <input {...props} type="text" required autoComplete="username" autoCapitalize="none" spellCheck={false} value={login} onChange={(e) => setLogin(e.target.value)} />}
        </Field>
        <Field label={t.admin.password}>
          {(props) => <input {...props} type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        {signIn.isError && <p className="form-error" role="alert">{error(signIn.error)}</p>}
        <button type="submit" className="button" disabled={signIn.isPending}>{t.admin.enter}</button>
      </form>
    </div>
  );
}
