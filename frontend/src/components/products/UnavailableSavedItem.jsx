import RemoveSavedButton from './RemoveSavedButton';
import { savedOn } from './SavedProductItem';

// No title, price, Seller or detail link: the server sends product = null.
export default function UnavailableSavedItem({ item, onRemoved }) {
  return <article className="product-card unavailable-saved" aria-label="Product no longer available">
    <div className="craft-placeholder" aria-hidden="true"><span>–</span><small>Unavailable</small></div>
    <div className="product-card-content">
      <h2>Product no longer available</h2>
      <p className="muted">This product was archived or removed, so its details are hidden.</p>
      <div className="actions product-card-actions"><span className="muted saved-date">{savedOn(item.savedAt)}</span><RemoveSavedButton productId={item.productId} onRemoved={onRemoved} /></div>
    </div>
  </article>;
}
