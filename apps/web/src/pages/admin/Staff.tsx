import type { StaffMember } from '@sofia/shared';
import { useMutation } from '@tanstack/react-query';
import { Copy, KeyRound, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { api, queryClient, useStaff } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { Field, LoadFailed, Skeleton } from '../../ui/parts';

const reload = () => queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });

export function AdminStaff() {
  const { t, error } = useI18n();
  const staff = useStaff();
  const [name, setName] = useState('');
  const [login, setLogin] = useState('');
  const [issued, setIssued] = useState<{ login: string; password: string } | null>(null);
  const add = useMutation({
    mutationFn: () => api.addStaff(login, name),
    onSuccess: ({ password }) => {
      setIssued({ login: login.trim().toLowerCase(), password });
      setName('');
      setLogin('');
      return reload();
    },
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    setIssued(null);
    add.mutate();
  }
  return (
    <div className="staff">
      <section className="sheet">
        <h2>{t.admin.staff}</h2>
        <p className="field-hint">{t.admin.staffText}</p>
        {issued && <Issued {...issued} />}
        {staff.isPending ? <Skeleton count={2} className="row" />
          : !staff.data ? <LoadFailed error={staff.error} retry={() => void staff.refetch()} />
          : <ul className="records">{staff.data.map((m) => <Member key={m.id} member={m} onPassword={(password) => setIssued({ login: m.login, password })} onGone={() => setIssued(null)} />)}</ul>}
      </section>
      <form className="sheet" onSubmit={submit}>
        <h2>{t.admin.newStaff}</h2>
        <Field label={t.admin.staffName}>
          {(props) => <input {...props} type="text" required maxLength={80} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label={t.admin.login} hint={t.admin.loginHint}>
          {(props) => <input {...props} type="text" required minLength={3} maxLength={30} pattern="\s*[A-Za-z0-9][A-Za-z0-9._\-]*\s*" autoComplete="off" autoCapitalize="none" spellCheck={false} value={login} onChange={(e) => setLogin(e.target.value)} />}
        </Field>
        {add.isError && <p className="form-error" role="alert">{error(add.error)}</p>}
        <button type="submit" className="button" disabled={add.isPending}>{t.admin.add}</button>
      </form>
    </div>
  );
}

function Issued({ login, password }: { login: string; password: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/admin\n${t.admin.login}: ${login}\n${t.admin.password}: ${password}`);
      setCopied(true);
    } catch {
      // Clipboard is blocked: the password can still be selected by hand.
    }
  }
  return (
    <div className="issued" role="status">
      <p>{t.admin.login}: <strong>{login}</strong><br />{t.admin.password}: <strong className="issued-password">{password}</strong></p>
      <p>{t.admin.passwordOnce}</p>
      <button type="button" className="button secondary" onClick={() => void copy()}><Copy aria-hidden="true" />{copied ? t.account.copied : t.account.copy}</button>
    </div>
  );
}

function Member({ member, onPassword, onGone }: { member: StaffMember; onPassword: (password: string) => void; onGone: () => void }) {
  const { t, error } = useI18n();
  const reset = useMutation({ mutationFn: () => api.resetStaff(member.id), onSuccess: ({ password }) => onPassword(password) });
  const remove = useMutation({ mutationFn: () => api.removeStaff(member.id), onSuccess: onGone, onSettled: reload });
  const failure = reset.error ?? remove.error;
  return (
    <li>
      <div>
        <strong>{member.name}</strong>
        <p>{member.login}</p>
        {failure && <p className="field-error" role="alert">{error(failure)}</p>}
      </div>
      {member.owner ? <span className="badge">{t.admin.owner}</span> : (
        <div className="member-actions">
          <button type="button" className="icon-button" aria-label={`${t.admin.reset}: ${member.name}`} title={t.admin.reset} disabled={reset.isPending} onClick={() => window.confirm(t.admin.resetConfirm) && reset.mutate()}><KeyRound aria-hidden="true" /></button>
          <button type="button" className="icon-button" aria-label={`${t.admin.removeStaff}: ${member.name}`} title={t.admin.removeStaff} disabled={remove.isPending} onClick={() => window.confirm(t.admin.removeConfirm) && remove.mutate()}><Trash2 aria-hidden="true" /></button>
        </div>
      )}
    </li>
  );
}
