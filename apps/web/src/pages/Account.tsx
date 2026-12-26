import { GAME_POINTS_CAP, type Order, type SessionInfo, type SessionUser } from '@sofia/shared';
import { useMutation } from '@tanstack/react-query';
import { Copy, ExternalLink, Gamepad2, Gift, LogOut, Package, Share2, ShieldCheck } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, queryClient, useMyOrders, useMyPoints, useSession } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { inAppBrowser, outsideLink, pageLink } from '../lib/inapp';
import { savedReferral, signInUrl } from '../lib/referral';
import { Field, fullPhone, LoadFailed, phoneDigits, PhoneInput, Skeleton } from '../ui/parts';

export function AccountPage() {
  const { t } = useI18n();
  const session = useSession();
  return (
    <div className="wrap page">
      <div className="page-head"><h1>{t.account.title}</h1></div>
      {session.isPending ? <Skeleton count={3} className="row" />
        : !session.data ? <LoadFailed error={session.error} retry={() => void session.refetch()} />
        : session.data.user ? <Profile user={session.data.user} />
        : <SignIn session={session.data} />}
    </div>
  );
}

function SignIn({ session }: { session: SessionInfo }) {
  const { t, error } = useI18n();
  const [search] = useSearchParams();
  const [email, setEmail] = useState('');
  const login = useMutation({
    mutationFn: () => api.devLogin(email, savedReferral()),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  return (
    <section className="signin sheet">
      <div className="signin-art" aria-hidden="true"><img src="/hero.webp" alt="" /></div>
      <div className="signin-body">
        <h2>{t.account.guestTitle}</h2>
        <p>{t.account.guestText}</p>
        {search.has('kirish') && <p className="form-error" role="alert">{t.account.failed}</p>}
        {session.googleEnabled
          ? <>{inAppBrowser && <OpenOutside />}<a className={inAppBrowser ? 'button secondary' : 'button'} href={signInUrl('/kabinet')}>{t.account.google}</a></>
          : <p className="field-hint">{t.account.googleOff}</p>}
        {session.devLogin && (
          <form className="dev-login" onSubmit={(e) => { e.preventDefault(); login.mutate(); }}>
            <Field label={`${t.account.dev}: ${t.account.email}`}>
              {(props) => <input {...props} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
            </Field>
            <button type="submit" className="button secondary" disabled={login.isPending}>{t.account.enter}</button>
            {login.isError && <p className="form-error" role="alert">{error(login.error)}</p>}
          </form>
        )}
      </div>
    </section>
  );
}

/** Google blocks its sign-in page inside Telegram and Instagram, so the way out comes first there. */
function OpenOutside() {
  const { t } = useI18n();
  return (
    <div className="outside">
      <p>{t.account.inApp}</p>
      <a className="button" href={outsideLink('/kabinet')} target="_blank" rel="noreferrer">{t.account.openBrowser}<ExternalLink aria-hidden="true" /></a>
      <CopyButton text={pageLink('/kabinet')} secondary />
      <p className="field-hint">{t.account.inAppHint}</p>
    </div>
  );
}

function CopyButton({ text, secondary }: { text: string; secondary?: boolean }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard is blocked: the person can still use the app's own menu or select the link.
    }
  }
  return (
    <button type="button" className={secondary ? 'button secondary' : 'button'} onClick={() => void copy()}>
      <Copy aria-hidden="true" /><span aria-live="polite">{copied ? t.account.copied : t.account.copy}</span>
    </button>
  );
}

function Profile({ user }: { user: SessionUser }) {
  const { t, points } = useI18n();
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['mine'] });
      queryClient.removeQueries({ queryKey: ['admin'] });
      return queryClient.invalidateQueries({ queryKey: ['session'] });
    },
  });
  const end = (
    <div className="button-row account-end">
      {user.isAdmin && <Link className="button" to="/admin"><ShieldCheck aria-hidden="true" />{t.nav.admin}</Link>}
      <button type="button" className="button light" disabled={logout.isPending} onClick={() => logout.mutate()}>
        <LogOut aria-hidden="true" />{t.account.logout}
      </button>
    </div>
  );
  if (!user.phone) return <div className="account register"><ProfileForm user={user} />{end}</div>;
  return (
    <div className="account">
      <section className="balance">
        <p>{t.account.balance}</p>
        <p className="balance-value">{points(user.points)}</p>
        <p>{t.account.worth}</p>
        <div className="balance-game">
          <p>{t.account.gameTotal}: <strong>{points(user.gamePoints)}</strong> / {points(GAME_POINTS_CAP)}</p>
          <progress max={GAME_POINTS_CAP} value={user.gamePoints} aria-label={t.account.gameTotal} />
          <Link className="button light" to="/bonuslar"><Gamepad2 aria-hidden="true" />{t.account.play}</Link>
        </div>
      </section>
      <Invite code={user.referralCode} />
      <Orders />
      <History />
      <ProfileForm user={user} />
      {end}
    </div>
  );
}

function Invite({ code }: { code: string }) {
  const { t } = useI18n();
  const link = `${window.location.origin}/?ref=${code}`;
  return (
    <section className="sheet">
      <h2>{t.account.invite}</h2>
      <p>{t.account.inviteText}</p>
      <Field label={t.account.link}>
        {(props) => <input {...props} type="text" readOnly value={link} onFocus={(e) => e.target.select()} />}
      </Field>
      <div className="button-row">
        <CopyButton text={link} />
        {'share' in navigator && (
          <button type="button" className="button secondary" onClick={() => void navigator.share({ title: 'Sofia Flowers', text: t.account.shareText, url: link }).catch(() => undefined)}>
            <Share2 aria-hidden="true" />{t.account.share}
          </button>
        )}
      </div>
    </section>
  );
}

export function StatusBadge({ order }: { order: Pick<Order, 'status' | 'fulfillment'> }) {
  const { t } = useI18n();
  const taken = order.status === 'delivered' && order.fulfillment === 'pickup';
  return <span className={`badge ${order.status}`}>{taken ? t.status.taken : t.status[order.status]}</span>;
}

function Orders() {
  const { t, money, day, name } = useI18n();
  const orders = useMyOrders();
  const list = orders.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section className="sheet">
      <h2>{t.account.orders}</h2>
      {orders.isPending ? <Skeleton count={2} className="row" />
        : orders.isError && !orders.data ? <LoadFailed error={orders.error} retry={() => void orders.refetch()} />
        : list.length === 0 ? <p className="quiet"><Package aria-hidden="true" />{t.account.noOrders}</p>
        : (
          <ul className="records">
            {list.map((order) => (
              <li key={order.id}>
                <div>
                  <strong>№ {order.number}</strong> · {day(order.createdAt)}
                  <p>{order.items.map((item) => `${name(item)} × ${item.quantity}`).join(', ')}</p>
                </div>
                <div className="record-end"><strong>{money(order.total)}</strong><StatusBadge order={order} /></div>
              </li>
            ))}
          </ul>
        )}
      {orders.hasNextPage && <button type="button" className="button secondary" disabled={orders.isFetchingNextPage} onClick={() => void orders.fetchNextPage()}>{t.common.more}</button>}
    </section>
  );
}

function History() {
  const { t, points, day } = useI18n();
  const history = useMyPoints();
  const list = history.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section className="sheet">
      <h2>{t.account.history}</h2>
      {history.isPending ? <Skeleton count={2} className="row" />
        : history.isError && !history.data ? <LoadFailed error={history.error} retry={() => void history.refetch()} />
        : list.length === 0 ? <p className="quiet"><Gift aria-hidden="true" />{t.account.noHistory}</p>
        : (
          <ul className="records">
            {list.map((entry) => (
              <li key={entry.id}>
                <div><strong>{t.reasons[entry.reason]}{entry.orderNumber !== null && ` № ${entry.orderNumber}`}</strong><p>{day(entry.createdAt)}</p></div>
                <strong className={entry.amount > 0 ? 'plus' : 'minus'}>{entry.amount > 0 ? '+' : '−'}{points(Math.abs(entry.amount))}</strong>
              </li>
            ))}
          </ul>
        )}
      {history.hasNextPage && <button type="button" className="button secondary" disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>{t.common.more}</button>}
    </section>
  );
}

function ProfileForm({ user }: { user: SessionUser }) {
  const { t, error } = useI18n();
  const [name, setName] = useState(user.name ?? '');
  const [phone, setPhone] = useState(phoneDigits(user.phone));
  const [checked, setChecked] = useState(false);
  const badPhone = !fullPhone(phone);
  const registering = !user.phone;
  const save = useMutation({
    mutationFn: () => api.saveProfile(name, fullPhone(phone)),
    onSuccess: (updated) =>
      queryClient.setQueryData<SessionInfo>(['session'], (old) => old && { ...old, user: updated }),
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (!badPhone) save.mutate();
  }
  return (
    <section className="sheet">
      <h2>{registering ? t.account.finish : t.account.profile}</h2>
      {registering && <p>{t.account.finishText}</p>}
      <p className="field-hint">{user.email}</p>
      <form onSubmit={submit} noValidate>
        <div className="pair">
          <Field label={t.cart.name}>
            {(props) => <input {...props} type="text" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <Field label={t.cart.phone} error={checked && badPhone ? t.cart.errPhone : undefined} optional={false}>
            {(props) => <PhoneInput {...props} value={phone} onChange={setPhone} />}
          </Field>
        </div>
        <button type="submit" className="button" disabled={save.isPending}>{registering ? t.account.register : t.account.save}</button>
        <span className="saved" role="status">{save.isSuccess && t.account.saved}</span>
        {save.isError && <p className="form-error" role="alert">{error(save.error)}</p>}
      </form>
    </section>
  );
}
