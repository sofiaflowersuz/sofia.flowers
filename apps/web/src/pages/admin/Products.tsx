import { type AdminProduct, MAX_DESCRIPTION, MAX_PRICE, PRODUCT_CATEGORIES, type ProductInput } from '@sofia/shared';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, ImagePlus, Pencil, Plus } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { api, queryClient, useAdminProducts } from '../../lib/api';
import { groupDigits, useI18n } from '../../lib/i18n';
import { squarePhoto } from '../../lib/photo';
import { Field, LoadFailed, Skeleton } from '../../ui/parts';

export function AdminProducts() {
  const { t, money, name } = useI18n();
  const products = useAdminProducts();
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null);
  const [saved, setSaved] = useState(false);

  if (editing) {
    return (
      <ProductForm
        product={editing === 'new' ? null : editing}
        onClose={(done) => {
          setSaved(done);
          setEditing(null);
        }}
      />
    );
  }
  const open = (target: AdminProduct | 'new') => {
    setSaved(false);
    setEditing(target);
  };
  return (
    <>
      <div className="products-bar">
        <button type="button" className="button" onClick={() => open('new')}><Plus aria-hidden="true" />{t.admin.newProduct}</button>
        <p className="saved" role="status">{saved && t.admin.productSaved}</p>
      </div>
      {products.isPending ? <Skeleton count={4} className="row" />
        : !products.data ? <LoadFailed error={products.error} retry={() => void products.refetch()} />
        : (
          <ul className="admin-products">
            {products.data.map((product) => (
              <li key={product.id} className={product.available ? 'admin-product' : 'admin-product off'}>
                <img src={product.image} alt="" width="88" height="88" loading="lazy" />
                <div>
                  <h2>{name(product)}</h2>
                  <p><strong>{money(product.price)}</strong>{product.oldPrice && <> <del>{money(product.oldPrice)}</del></>}</p>
                  <p className="tags">
                    <span>{t.home[product.category]}</span>
                    {!product.available && <span className="badge preparing">{t.admin.hidden}</span>}
                    {product.available && product.onSale && <span className="badge">{t.nav.sale}</span>}
                  </p>
                </div>
                <button type="button" className="icon-button" aria-label={`${t.admin.edit}: ${name(product)}`} title={t.admin.edit} onClick={() => open(product)}><Pencil aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        )}
    </>
  );
}

const digits = (text: string) => text.replace(/\D/g, '').slice(0, 9);
const shown = (value: string) => (value ? groupDigits(Number(value)) : '');

function ProductForm({ product, onClose }: { product: AdminProduct | null; onClose: (saved: boolean) => void }) {
  const { t, error } = useI18n();
  const [form, setForm] = useState({
    nameUz: product?.nameUz ?? '',
    nameRu: product?.nameRu ?? '',
    category: product?.category ?? PRODUCT_CATEGORIES[0],
    price: product ? String(product.price) : '',
    oldPrice: product?.oldPrice ? String(product.oldPrice) : '',
    descriptionUz: product?.descriptionUz ?? '',
    descriptionRu: product?.descriptionRu ?? '',
    pointsPercent: String(product?.pointsPercent ?? 10),
    available: product?.available ?? true,
    onHome: product?.onHome ?? true,
    onSale: product?.onSale ?? false,
  });
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [checked, setChecked] = useState(false);
  const uploaded = useRef<{ blob: Blob; image: string } | null>(null);
  const element = useRef<HTMLFormElement>(null);
  const change = (next: Partial<typeof form>) => setForm((old) => ({ ...old, ...next }));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);

  const price = Number(form.price);
  const oldPrice = form.oldPrice ? Number(form.oldPrice) : null;
  const errors = {
    photo: photoFailed ? t.admin.photoFailed : !photo && !product ? t.admin.photoNeeded : undefined,
    nameUz: form.nameUz.trim() ? undefined : t.admin.nameNeeded,
    price: price >= 1000 && price <= MAX_PRICE ? undefined : t.admin.badPrice,
    oldPrice: oldPrice === null || (oldPrice > price && oldPrice <= MAX_PRICE) ? undefined : t.admin.badOldPrice,
    percent: form.pointsPercent !== '' && Number(form.pointsPercent) <= 100 ? undefined : t.admin.badPercent,
  };

  const save = useMutation({
    mutationFn: async () => {
      let image = product?.image ?? '';
      if (photo) {
        // Trying again after a failed save does not send the same photo twice.
        if (uploaded.current?.blob !== photo.blob) uploaded.current = { blob: photo.blob, image: (await api.uploadImage(photo.blob)).image };
        image = uploaded.current.image;
      }
      const nameUz = form.nameUz.trim();
      const input: ProductInput = { ...form, nameUz, nameRu: form.nameRu.trim() || nameUz, price, oldPrice, pointsPercent: Number(form.pointsPercent), image };
      return api.saveProduct(product?.id ?? null, input);
    },
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      onClose(true);
    },
  });

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const blob = await squarePhoto(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      setPhotoFailed(false);
    } catch {
      setPhotoFailed(true);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (Object.values(errors).some(Boolean)) {
      requestAnimationFrame(() => element.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    save.mutate();
  }

  const image = photo?.url ?? product?.image;
  const photoError = photoFailed || checked ? errors.photo : undefined;
  return (
    <form ref={element} className="sheet product-form" onSubmit={submit} noValidate>
      <button type="button" className="link-button product-back" onClick={() => onClose(false)}><ArrowLeft aria-hidden="true" />{t.admin.back}</button>
      <h2>{product ? t.admin.editProduct : t.admin.newProduct}</h2>
      <div className="product-photo">
        <label className="photo-pick">
          {image ? <img src={image} alt="" /> : <span className="photo-empty"><ImagePlus aria-hidden="true" /></span>}
          <span className="button secondary">{image ? t.admin.changePhoto : t.admin.choosePhoto}</span>
          <input type="file" accept="image/*" aria-label={t.admin.photo} aria-invalid={photoError ? true : undefined} aria-describedby="photo-note" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        <p id="photo-note" className={photoError ? 'field-error' : 'field-hint'} role={photoError ? 'alert' : undefined}>{photoError ?? t.admin.photoHint}</p>
      </div>
      <div className="product-fields">
        <Field label={t.admin.nameUz} error={checked ? errors.nameUz : undefined} optional={false}>
          {(props) => <input {...props} type="text" maxLength={120} value={form.nameUz} onChange={(e) => change({ nameUz: e.target.value })} />}
        </Field>
        <Field label={t.admin.nameRu} hint={t.admin.nameRuHint} optional>
          {(props) => <input {...props} type="text" maxLength={120} value={form.nameRu} onChange={(e) => change({ nameRu: e.target.value })} />}
        </Field>
        <Field label={t.admin.category}>
          {(props) => (
            <select {...props} value={form.category} onChange={(e) => change({ category: e.target.value as ProductInput['category'] })}>
              {PRODUCT_CATEGORIES.map((id) => <option key={id} value={id}>{t.home[id]}</option>)}
            </select>
          )}
        </Field>
        <div className="pair">
          <Field label={t.admin.price} error={checked ? errors.price : undefined} optional={false}>
            {(props) => <input {...props} type="text" inputMode="numeric" value={shown(form.price)} onChange={(e) => change({ price: digits(e.target.value) })} />}
          </Field>
          <Field label={t.admin.oldPrice} hint={t.admin.oldPriceHint} error={checked ? errors.oldPrice : undefined} optional>
            {(props) => <input {...props} type="text" inputMode="numeric" value={shown(form.oldPrice)} onChange={(e) => change({ oldPrice: digits(e.target.value) })} />}
          </Field>
        </div>
        <Field label={t.admin.pointsPercent} hint={t.admin.pointsHint} error={checked ? errors.percent : undefined} optional={false}>
          {(props) => <input {...props} type="text" inputMode="numeric" value={form.pointsPercent} onChange={(e) => change({ pointsPercent: digits(e.target.value).slice(0, 3) })} />}
        </Field>
        <Field label={t.admin.descriptionUz} hint={t.admin.descriptionHint} optional>
          {(props) => <textarea {...props} rows={3} maxLength={MAX_DESCRIPTION} value={form.descriptionUz} onChange={(e) => change({ descriptionUz: e.target.value })} />}
        </Field>
        <Field label={t.admin.descriptionRu} hint={t.admin.descriptionRuHint} optional>
          {(props) => <textarea {...props} rows={3} maxLength={MAX_DESCRIPTION} value={form.descriptionRu} onChange={(e) => change({ descriptionRu: e.target.value })} />}
        </Field>
        {([['available', t.admin.availableHint], ['onHome'], ['onSale', t.admin.onSaleHint]] as const).map(([key, hint]) => (
          <label key={key} className="toggle">
            <input type="checkbox" checked={form[key]} onChange={(e) => change({ [key]: e.target.checked })} />
            <span><strong>{t.admin[key]}</strong>{hint && <small>{hint}</small>}</span>
          </label>
        ))}
        {save.isError && <p className="form-error" role="alert">{error(save.error)}</p>}
        <button type="submit" className="button" disabled={save.isPending}>{save.isPending ? t.admin.saving : t.admin.save}</button>
      </div>
    </form>
  );
}
