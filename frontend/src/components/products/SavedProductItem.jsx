import ProductCard from './ProductCard';
import RemoveSavedButton from './RemoveSavedButton';

export const savedOn = value => 'Saved on ' + new Date(value).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });

export default function SavedProductItem({ item, onRemoved }) {
  return <ProductCard product={item.product}>
    <span className="muted saved-date">{savedOn(item.savedAt)}</span>
    <RemoveSavedButton productId={item.productId} onRemoved={onRemoved} />
  </ProductCard>;
}
