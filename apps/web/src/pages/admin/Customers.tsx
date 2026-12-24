import type { AdminCustomer } from '@sofia/shared';
import { useMutation } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { type FormEvent, useDeferredValue, useState } from 'react';
import { api, queryClient, useAdminCustomers } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { Field, LoadFailed, Notice, Skeleton } from '../../ui/parts';

export function AdminCustomers() {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const customers = useAdminCustomers(useDeferredValue(query.trim()));
  const list = customers.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <>
      <div className="sheet search">
        <Field label={t.admin.search}>
          {(props) => <input {...props} type="search" maxLength={80} value={query} onChange={(e) => setQuery(e.target.value)} />}
        </Field>
      </div>
      {customers.isPending ? <Skeleton count={3} className="row" />
        : customers.isError && !customers.data ? <LoadFailed error={customers.error} retry={() => void customers.refetch()} />
        : list.length === 0 ? <Notice title={t.admin.noCustomers} icon={<Users />} />
        : <ul className="admin-list">{list.map((c) => <CustomerCard key={c.id} customer={c} />)}</ul>}
      {customers.hasNextPage && <button type="button" className="button light" disabled={customers.isFetchingNextPage} onClick={() => void customers.fetchNextPage()}>{t.common.more}</button>}
    </>
  );
}

function CustomerCard({ customer }: { customer: AdminCustomer }) {
  const { t, points, error } = useI18n();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const value = Number(amount.replace(/[\s\u00a0]/g, '').replace('−', '-'));
  const adjust = useMutation({
    mutationFn: () => api.adjustPoints(customer.id, value, note.trim()),
    onSuccess: () => {
      setOpen(false);
      setAmount('');
      setNote('');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
      void queryClient.invalidateQueries({ queryKey: ['session'] });
    },
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    adjust.mutate();
  }
  return (
    <li className="sheet admin-customer">
      <div>
        <h2>{customer.name ?? customer.email}</h2>
        <p>{customer.email}{customer.phone && <> · <a href={`tel:${customer.phone}`}>{customer.phone}</a></>}</p>
        <p>{customer.orders} {t.admin.ordersCount}</p>
      </div>
      <div className="record-end">
        <strong>{points(customer.points)}</strong>
        <button type="button" className="button secondary" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? t.admin.cancel : t.admin.adjust}</button>
      </div>
      {open && (
        <form className="adjust" onSubmit={submit}>
          <Field label={t.admin.amount}>
            {(props) => <input {...props} type="text" required value={amount} onChange={(e) => setAmount(e.target.value)} />}
          </Field>
          <Field label={t.admin.note}>
            {(props) => <input {...props} type="text" required maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
          <button type="submit" className="button" disabled={adjust.isPending || !Number.isInteger(value) || value === 0 || !note.trim()}>{t.admin.apply}</button>
          {adjust.isError && <p className="form-error" role="alert">{error(adjust.error)}</p>}
        </form>
      )}
    </li>
  );
}
