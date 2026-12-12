import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { listSavedProducts } from '../api/savedProductApi';
import useProductResource from '../hooks/useProductResource';
import ProductSession from '../components/products/ProductSession';
import SavedProductItem from '../components/products/SavedProductItem';
import UnavailableSavedItem from '../components/products/UnavailableSavedItem';
import '../components/products/saved-products.css';

function SavedList() {
  const resource = useProductResource(listSavedProducts);
  const [removed, setRemoved] = useState(() => new Set());
  const onRemoved = useCallback(productId => setRemoved(previous => new Set(previous).add(productId)), []);
  const items = (resource.data || []).filter(item => !removed.has(item.productId));
  return <section>
    <header className="product-toolbar workspace-header"><div><p className="eyebrow">Your marketplace</p><h1>Saved products</h1><p className="muted">Products you saved while browsing. Only you can see this list.</p></div>
      {!resource.loading && !resource.error && <span className="saved-count">{items.length} saved</span>}</header>
    {resource.loading ? <div className="product-state" role="status"><p><strong>Loading saved products…</strong></p><p className="muted">Only your own saved products are shown.</p></div>
      : resource.error ? <section className="product-state feedback error" role="alert"><h2>We could not load your saved products.</h2><p>Nothing has been removed. Try again.</p><button className="button secondary" onClick={resource.reload}>Retry</button></section>
      : items.length ? <div className="product-grid">{items.map(item => item.product
        ? <SavedProductItem key={item.productId} item={item} onRemoved={onRemoved} />
        : <UnavailableSavedItem key={item.productId} item={item} onRemoved={onRemoved} />)}</div>
      : <div className="product-state"><h2>No saved products yet.</h2><p className="muted">Select Save while you browse. Saved products stay here until you remove them.</p><Link className="button" to="/products">Browse products</Link></div>}
  </section>;
}

// ProductSession remounts the list when the account changes, so no other account's data stays on screen.
export default function SavedProducts() { return <ProductSession><SavedList /></ProductSession>; }
