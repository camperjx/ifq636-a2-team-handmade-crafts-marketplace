import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { searchProducts } from '../api/productApi';
import { useAuth } from '../context/AuthContext';
import useProductResource from '../hooks/useProductResource';
import ProductSession from '../components/products/ProductSession';
import ProductCard from '../components/products/ProductCard';
import CatalogueControls from '../components/products/CatalogueControls';
import SaveAction from '../components/products/SaveAction';
import { DEFAULT_CRITERIA } from '../utils/catalogueSearch';

// Buyer: Save. Guest: Sign in to save (no automatic save after sign-in). Seller: nothing.
function SaveControl({ role, productId }) {
  if (role === 'buyer') return <SaveAction productId={productId} />;
  if (!role) return <Link className="button secondary compact" to="/login" state={{ from: { pathname: '/products' } }}>Sign in to save</Link>;
  return null;
}

function Catalogue() {
  const { user } = useAuth();
  const [criteria, setCriteria] = useState(DEFAULT_CRITERIA);
  // One request per Search, Clear or Sort: the loader changes only when criteria change.
  const loader = useCallback(options => searchProducts(criteria, options), [criteria]);
  const resource = useProductResource(loader);
  const products = resource.data || [];
  const clear = () => setCriteria(DEFAULT_CRITERIA);
  return <section>
    <header className="marketplace-intro product-hero"><div><p className="eyebrow">Thoughtfully made. Individually crafted.</p><h1>Explore handmade products</h1><p>Discover original work and the details that make each piece special.</p></div><span className="hero-emblem" aria-hidden="true">h</span></header>
    <div className="product-toolbar"><div><h2>The collection</h2><p className="muted">Active listings from our makers · Prices in AUD</p></div><div className="actions"><button className="button secondary compact" disabled={resource.loading} onClick={resource.reload}>Reload products</button>{user?.role === 'seller' && <Link className="button compact" to="/seller/products">My products</Link>}</div></div>
    <CatalogueControls criteria={criteria} onChange={setCriteria} disabled={resource.loading} />
    {resource.loading ? <div className="product-state" role="status"><span className="eyebrow">One moment</span><p>Loading products…</p></div>
      : resource.error ? <section className="product-state feedback error" role="alert"><h2>We could not load products.</h2><p>Your search is kept. Try again.</p><button className="button secondary" onClick={resource.reload}>Retry</button></section>
      : products.length ? <>
        <p className="catalogue-summary muted" role="status">{products.length} {products.length === 1 ? 'product' : 'products'}</p>
        <div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product}><SaveControl role={user?.role} productId={product.id} /></ProductCard>)}</div>
      </>
      : criteria.q ? <div className="product-state"><h3>No products found.</h3><p className="muted">Try another word in the product title, or clear the search to see all products.</p><button className="button secondary" onClick={clear}>Clear</button></div>
      : <div className="product-state"><h3>No products are available yet.</h3><p className="muted">Our makers are preparing their listings. Come back soon.</p>{user?.role === 'seller' && <Link className="button" to="/seller/products/new">Create product</Link>}</div>}
  </section>;
}

export default function ProductCatalog() { return <ProductSession><Catalogue /></ProductSession>; }
