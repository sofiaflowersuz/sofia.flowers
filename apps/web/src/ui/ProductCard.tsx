import { MAX_QUANTITY, type Product } from '@sofia/shared';
import { Gift, Heart, Minus, Plus, ShoppingBasket } from 'lucide-react';
import { addToCart, setQuantity, useCart } from '../lib/cart';
import { toggleFavourite, useFavourites } from '../lib/favourites';
import { useI18n } from '../lib/i18n';

export function ProductCard({ product }: { product: Product }) {
  const { t, lang, money, points, name } = useI18n();
  const quantity = useCart()[product.id] ?? 0;
  const loved = useFavourites().includes(product.id);
  const title = name(product);
  const description = (lang === 'ru' && product.descriptionRu) || product.descriptionUz || product.descriptionRu;
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  return (
    <li className="card">
      <div className="card-photo">
        <img src={product.image} alt={title} width="840" height="840" loading="lazy" />
        {discount > 0 && <span className="discount">−{discount}%</span>}
        <button type="button" className="heart" aria-pressed={loved} aria-label={`${t.home.favourite}: ${title}`} onClick={() => toggleFavourite(product.id)}>
          <Heart aria-hidden="true" />
        </button>
      </div>
      <h3>{title}</h3>
      {description && <details className="card-details"><summary>{t.catalog.details}<span className="sr-only">: {title}</span></summary><p>{description}</p></details>}
      <p className="card-price">
        <strong>{product.oldPrice && <span className="sr-only">{t.catalog.newPrice}: </span>}{money(product.price)}</strong>
        {product.oldPrice && (
          <del><span className="sr-only">{t.catalog.oldPrice}: </span>{money(product.oldPrice)}</del>
        )}
      </p>
      <p className="points-pill"><Gift aria-hidden="true" />+{points(product.points)}</p>
      {quantity === 0 ? (
        <button type="button" className="button card-add" aria-label={`${t.catalog.add}: ${title}`} onClick={() => addToCart(product.id)}>
          <ShoppingBasket aria-hidden="true" />{t.catalog.add}
        </button>
      ) : (
        <div className="stepper card-add" role="group" aria-label={`${t.cart.quantity}: ${title}`}>
          <button type="button" aria-label={t.cart.less} onClick={() => setQuantity(product.id, quantity - 1)}><Minus aria-hidden="true" /></button>
          <span aria-live="polite">{quantity}</span>
          <button type="button" aria-label={t.cart.more} disabled={quantity >= MAX_QUANTITY} onClick={() => addToCart(product.id)}><Plus aria-hidden="true" /></button>
        </div>
      )}
    </li>
  );
}
