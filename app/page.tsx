'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';

type Product = { uuid?: string; id?: string; name?: string; slug?: string; description?: string; price?: number | string; discountedPrice?: number | string; image?: string; imageUrl?: string; imageUrls?: string[]; images?: (string | { url?: string; src?: string })[]; thumbnail?: string; category?: { name?: string }; categories?: { name?: string }[]; options?: unknown[]; variations?: unknown[]; productVariants?: unknown[]; stock?: number; quantity?: number; is_featured?: boolean };
type Category = { id?: string; uuid?: string; name: string; slug?: string; image?: string };
const API = process.env.NEXT_PUBLIC_NILE_API_URL || 'https://api.nile.ng/storefront/v1';
const KEY = process.env.NEXT_PUBLIC_NILE_API_KEY;
const amount = (v: any): number => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') return Number(v.replace(/[^0-9.-]/g, '')) || 0;
  if (v && typeof v === 'object') return amount(v.amount ?? v.value ?? v.price ?? v.discountedPrice ?? v.sellingPrice);
  return 0;
};
const money = (v: Product['price']) => { const n = amount(v); return n > 0 ? `₦${n.toLocaleString('en-NG')}` : 'Price on request'; };
const productPrices = (p: Product) => {
  const regular = amount(p.price); const sale = amount(p.discountedPrice);
  const variants = (p.productVariants || []).flatMap((v: any) => [amount(v?.discountedPrice), amount(v?.price), amount(v?.variant?.discountedPrice), amount(v?.variant?.price)]).filter(n => n > 0);
  const values = regular || sale ? [sale || regular] : variants;
  return { regular, sale, values, low: values.length ? Math.min(...values) : 0, high: values.length ? Math.max(...values) : 0 };
};
const productPriceLabel = (p: Product) => { const x = productPrices(p); if (!x.values.length) return 'Price on request'; return x.low === x.high ? money(x.low) : `${money(x.low)} – ${money(x.high)}`; };
const imageOf = (p: Product) => { const i = p.images?.[0]; return typeof i === 'string' ? i : i?.url || i?.src || p.imageUrl || p.imageUrls?.[0] || p.image || p.thumbnail || ''; };
const idOf = (p: Product) => String(p.uuid || p.id || p.slug || p.name);

function extract<T>(body: any): T[] { const x = body?.responseObject ?? body?.data ?? body; return Array.isArray(x) ? x : Array.isArray(x?.items) ? x.items : Array.isArray(x?.products) ? x.products : Array.isArray(x?.categories) ? x.categories : []; }
async function get<T>(path: string): Promise<T[]> {
  const r = await fetch(`${API}${path}`, { headers: KEY ? { 'x-api-key': KEY } : {}, cache: 'no-store' });
  if (!r.ok) throw new Error(r.status === 403 ? 'Nile rejected this browser origin. Add http://localhost:3001 to the publishable key allowlist.' : `Nile returned ${r.status} for ${path}.`);
  const b = await r.json();
  if (b?.success === false) throw new Error(b?.message || 'Nile could not load this content.');
  return extract<T>(b);
}
async function getAllProducts(): Promise<Product[]> {
  const first = await fetch(`${API}/products`, { headers: KEY ? { 'x-api-key': KEY } : {}, cache: 'no-store' });
  if (!first.ok) throw new Error(first.status === 403 ? 'Nile rejected this browser origin. Add http://localhost:3001 to the publishable key allowlist.' : `Nile returned ${first.status} for /products.`);
  const body = await first.json(); const response = body?.responseObject ?? body?.data ?? body;
  if (body?.success === false) throw new Error(body?.message || 'Nile could not load products.');
  const products: Product[] = Array.isArray(response?.products) ? response.products : extract<Product>(body);
  const totalPages = Math.min(25, Math.max(1, Number(response?.meta?.totalPages) || 1));
  const rest = await Promise.all(Array.from({ length: totalPages - 1 }, (_, index) => get<Product>(`/products?page=${index + 2}`)));
  return [...products, ...rest.flat()];
}

function ProductCard({ p, liked, onLike, onAdd }: { p: Product; liked: boolean; onLike: () => void; onAdd: () => void }) {
  const image = imageOf(p); const pricing = productPrices(p); const price = pricing.sale || pricing.low; const old = pricing.regular;
  return <article className="product-card">
    <div className="product-photo">{image ? <img src={image} alt={p.name || 'Bedding product'} loading="lazy" /> : <div className="image-empty">RICKYSFASHIONEMPIRE</div>}
      {pricing.sale && old > price && <span className="sale-tag">SALE</span>}
      <button className={`heart ${liked ? 'liked' : ''}`} aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'} onClick={onLike}><Heart size={18} fill={liked ? 'currentColor' : 'none'} /></button>
      <button className="quick-add" onClick={onAdd}>Add to bag <ArrowRight size={14} /></button>
    </div>
    <div className="product-copy"><h3>{p.name || 'Untitled product'}</h3><p>{pricing.sale && old > price && <del>{money(old)}</del>} <strong>{productPriceLabel(p)}</strong></p></div>
  </article>;
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]); const [categories, setCategories] = useState<Category[]>([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(''); const [searchOpen, setSearchOpen] = useState(false); const [cartOpen, setCartOpen] = useState(false); const [mobileOpen, setMobileOpen] = useState(false); const [slide, setSlide] = useState(0);
  const [liked, setLiked] = useState<string[]>([]); const [cart, setCart] = useState<{ product: Product; qty: number }[]>([]);
  useEffect(() => { try { setLiked(JSON.parse(localStorage.getItem('rfe-wishlist') || '[]')); setCart(JSON.parse(localStorage.getItem('rfe-cart') || '[]')); } catch {} }, []);
  useEffect(() => { localStorage.setItem('rfe-wishlist', JSON.stringify(liked)); }, [liked]);
  useEffect(() => { localStorage.setItem('rfe-cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    if (!KEY) { setError('Add the publishable Nile key to .env.local to load the live collection.'); setLoading(false); return; }
    let active = true;
    const load = async () => { try { const [ps, cs] = await Promise.all([getAllProducts(), get<Category>('/categories')]); if (active) { setProducts(ps); setCategories(cs); setError(''); } } catch (e) { if (active) setError(e instanceof Error ? e.message : 'Could not connect to Nile.'); } finally { if (active) setLoading(false); } };
    load(); const timer = setInterval(load, 30000); window.addEventListener('focus', load); return () => { active = false; clearInterval(timer); window.removeEventListener('focus', load); };
  }, []);
  const filtered = useMemo(() => products.filter(p => (p.name || '').toLowerCase().includes(query.toLowerCase())), [products, query]);
  const add = (p: Product) => setCart(prev => { const i = prev.findIndex(x => idOf(x.product) === idOf(p)); return i < 0 ? [...prev, { product: p, qty: 1 }] : prev.map((x, n) => n === i ? { ...x, qty: x.qty + 1 } : x); });
  const count = cart.reduce((n, x) => n + x.qty, 0); const total = cart.reduce((n, x) => n + productPrices(x.product).low * x.qty, 0);
  const slides = [
    { eyebrow: 'THE LUXURY BEDDING COLLECTION', title: <>Come Home<br />to Comfort.</>, text: 'Beautiful bedding for the moments that matter most.', cta: 'Shop the Collection', image: products.find(p => /duvet|bedding|bed set/i.test(p.name || '')) },
    { eyebrow: 'THE TURKISH EDIT', title: <>A Little Luxury,<br />Every Night.</>, text: 'Discover beautifully finished Turkish duvet sets.', cta: 'Explore Turkish Bedding', image: products.find(p => /turkish/i.test(p.name || '')) },
    { eyebrow: 'THE COMFORT COLLECTION', title: <>Slow Mornings.<br />Softer Moments.</>, text: 'Wrap yourself in comfort with luxury bathrobes.', cta: 'Shop Bathrobes', image: products.find(p => /bathrobe/i.test(p.name || '')) },
  ];
  useEffect(() => { const t = setInterval(() => setSlide(s => (s + 1) % 3), 6500); return () => clearInterval(t); }, []);
  const shop = (name?: string) => { const c = categories.find(x => x.name.toLowerCase().includes((name || '').toLowerCase())); if (c) window.location.hash = `collection-${c.slug || c.id || c.name.toLowerCase().replaceAll(' ', '-')}`; else document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' }); };

  return <main>
    <div className="announcement">A softer kind of luxury, made for home <span>✦</span> Lagos, Nigeria</div>
    <header className="header"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Open menu"><Menu /></button><div className="header-side"><button className="text-icon" onClick={() => setSearchOpen(true)}><Search size={18} /><span>Search</span></button></div><a href="#top" className="brand-link" aria-label="Rickysfashionempire home"><img className="brand-logo" src="/rickysfashionempire-logo.jpeg" alt="Ricky Fashion Empire" /></a><div className="header-side right"><button className="text-icon" onClick={() => setSearchOpen(true)}><Search size={18} /><span>Search</span></button><button className="text-icon" onClick={() => setCartOpen(true)}><ShoppingBag size={19} /><span>Bag ({count})</span></button></div></header>
    <nav className={`nav ${mobileOpen ? 'nav-open' : ''}`} aria-label="Shop categories"><a href="#collection">Shop all</a>{categories.slice(0, 8).map(c => <a key={c.id || c.name} href={`#collection-${c.slug || c.id || c.name.toLowerCase().replaceAll(' ', '-')}`}>{c.name}</a>)}<a href="#about">Our story</a></nav>
    <section className="hero" id="top"><div className="hero-image" style={{ backgroundImage: slides[slide].image && imageOf(slides[slide].image!) ? `url('${imageOf(slides[slide].image!)}')` : undefined }} /><div className="hero-shade" /><div className="hero-content" key={slide}><p className="eyebrow">{slides[slide].eyebrow}</p><h1>{slides[slide].title}</h1><p className="hero-text">{slides[slide].text}</p><button className="button button-light" onClick={() => shop(slide === 1 ? 'Turkish' : slide === 2 ? 'Bathrobe' : 'bedding')}>{slides[slide].cta}<ArrowRight size={16} /></button></div><div className="hero-controls"><button aria-label="Previous campaign" onClick={() => setSlide((slide + 2) % 3)}><ChevronLeft /></button><span>0{slide + 1} <i /> 03</span><button aria-label="Next campaign" onClick={() => setSlide((slide + 1) % 3)}><ChevronRight /></button></div><a href="#collection" className="scroll-cue">DISCOVER <ArrowDown size={13} /></a></section>
    <div className="ticker"><div>REST EASY <b>✦</b> WAKE UP BEAUTIFUL <b>✦</b> HOME IS YOUR SOFTEST PLACE <b>✦</b> REST EASY <b>✦</b> WAKE UP BEAUTIFUL <b>✦</b> HOME IS YOUR SOFTEST PLACE <b>✦</b></div></div>
    <section className="section categories-section"><div className="section-heading"><div><p className="eyebrow dark">A HOME, YOUR WAY</p><h2>Shop by category</h2></div><a className="under-link" href="#collection">Explore everything <ArrowRight size={15} /></a></div><div className="category-grid">{categories.slice(0, 6).map((c, i) => { const p = products.find(x => x.categories?.some(y => y.name === c.name) || x.category?.name === c.name); const src = c.image || (p ? imageOf(p) : ''); return <a className={`category-tile category-${i}`} href="#collection" key={c.id || c.name}><div>{src && <img src={src} alt="" loading="lazy" />}<span className="category-number">0{i + 1}</span></div><h3>{c.name}<ArrowRight size={15} /></h3></a>; })}</div></section>
    <section className="turkish-banner"><div className="turkish-image" style={{ backgroundImage: products.find(p => /turkish/i.test(p.name || '')) && imageOf(products.find(p => /turkish/i.test(p.name || ''))!) ? `url('${imageOf(products.find(p => /turkish/i.test(p.name || ''))!)}')` : undefined }} /><div className="turkish-copy"><p className="eyebrow">THE TURKISH EDIT</p><h2>Texture to<br />tuck into.</h2><p>Thoughtful details. Beautifully soft finishes.<br />A bedroom that feels like a retreat.</p><button className="button button-light" onClick={() => shop('Turkish')}>Discover the edit <ArrowRight size={16} /></button></div></section>
    {error && <div className="api-note"><span className="api-dot" />{error}</div>}
    <section className="section products-section" id="collection"><div className="section-heading"><div><p className="eyebrow dark">LOVED AT HOME</p><h2>Best sellers</h2></div><a className="under-link" href="#all-products">Shop all products <ArrowRight size={15} /></a></div><div className="product-grid">{loading ? Array.from({ length: 4 }, (_, i) => <div className="skeleton" key={i} />) : filtered.slice(0, 4).map(p => <ProductCard key={idOf(p)} p={p} liked={liked.includes(idOf(p))} onLike={() => setLiked(x => x.includes(idOf(p)) ? x.filter(k => k !== idOf(p)) : [...x, idOf(p)])} onAdd={() => add(p)} />)}</div>{!loading && !products.length && <p className="empty-state">Your collection will appear here as soon as the Nile connection is configured.</p>}</section>
    <section className="editorial-grid"><div className="editorial duvet"><div><p className="eyebrow">THE ART OF MAKING THE BED</p><h2>Dress your<br />bed beautifully.</h2><button className="under-link light-link" onClick={() => shop('bedding')}>Shop duvet sets <ArrowRight size={15} /></button></div></div><div className="editorial robe"><div><p className="eyebrow">A MOMENT, JUST FOR YOU</p><h2>Everyday<br />indulgence.</h2><button className="under-link light-link" onClick={() => shop('bathrobe')}>Shop bathrobes <ArrowRight size={15} /></button></div></div></section>
    <section className="section products-section arrivals" id="all-products"><div className="section-heading"><div><p className="eyebrow dark">FRESH FINDS</p><h2>New arrivals</h2></div><a className="under-link" href="#collection">View the collection <ArrowRight size={15} /></a></div><div className="product-grid">{products.slice(-4).reverse().map(p => <ProductCard key={idOf(p)} p={p} liked={liked.includes(idOf(p))} onLike={() => setLiked(x => x.includes(idOf(p)) ? x.filter(k => k !== idOf(p)) : [...x, idOf(p)])} onAdd={() => add(p)} />)}</div></section>
    <section className="wide-message"><p className="eyebrow">MAKE ROOM FOR REST</p><h2>Let the day fall away.</h2><a href="#collection">Find your softer side <ArrowRight size={15} /></a></section>
    <section className="section products-section"><div className="section-heading"><div><p className="eyebrow dark">THE PIECES THAT MAKE IT YOURS</p><h2>Complete your bedroom</h2></div></div><div className="product-grid">{products.filter(p => /pillow|topper|cover|blanket/i.test(p.name || '')).slice(0, 4).map(p => <ProductCard key={idOf(p)} p={p} liked={liked.includes(idOf(p))} onLike={() => setLiked(x => x.includes(idOf(p)) ? x.filter(k => k !== idOf(p)) : [...x, idOf(p)])} onAdd={() => add(p)} />)}</div></section>
    <section className="about" id="about"><p className="eyebrow dark">A NOTE FROM US</p><h2>Making home<br />feel beautiful.</h2><p>At Rickysfashionempire, we believe that comfort is one of life’s everyday luxuries. Our collection brings together beautiful bedding, duvet sets, pillows, bathrobes and thoughtfully selected home essentials to help you create a space that feels personal, inviting and effortlessly elegant.</p><a className="under-link" href="#collection">Explore our collection <ArrowRight size={15} /></a></section>
    <footer className="footer"><div className="footer-brand"><a href="#top" className="brand-link footer-brand-link" aria-label="Rickysfashionempire home"><img className="brand-logo footer-logo" src="/rickysfashionempire-logo.jpeg" alt="Ricky Fashion Empire" /></a><p>Beautiful things for your softer place.</p></div><div><h4>DISCOVER</h4><a href="#collection">Shop all</a>{categories.slice(0, 5).map(c => <a key={c.name} href="#collection">{c.name}</a>)}</div><div><h4>HERE TO HELP</h4><a href="mailto:aderonkeoluyemi833@gmail.com">Email us</a><a href="tel:+2348165615489">+234 816 561 5489</a><a href="https://wa.me/2348165615489" target="_blank">WhatsApp</a><a href="#contact">Contact</a></div><div className="footer-contact" id="contact"><h4>VISIT US</h4><p>9B Adeshina Avenue,<br />Marshy Hill Estate,<br />Lagos, Nigeria.</p><p>Thoughtfully made for home,<br />right here in Nigeria.</p></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Rickysfashionempire</span><span>Prices in Nigerian Naira · <a href="https://nile.ng" target="_blank">Powered by Nile</a></span></div></footer>
    <a className="whatsapp" href="https://wa.me/2348165615489?text=Hello%20Rickysfashionempire%2C%20I%20have%20a%20question." target="_blank" aria-label="Chat with us on WhatsApp">WA</a>
    {searchOpen && <div className="overlay" onMouseDown={e => e.target === e.currentTarget && setSearchOpen(false)}><section className="search-panel"><div className="panel-head"><h2>Find something lovely</h2><button className="icon-button" onClick={() => setSearchOpen(false)}><X /></button></div><div className="search-field"><Search /><input autoFocus placeholder="Search bedding, bathrobes…" value={query} onChange={e => setQuery(e.target.value)} /></div><div className="search-results">{filtered.slice(0, 8).map(p => <button key={idOf(p)} onClick={() => { setSearchOpen(false); document.getElementById('all-products')?.scrollIntoView({ behavior: 'smooth' }); }}><img src={imageOf(p)} alt="" /><span>{p.name}<small>{money(p.discountedPrice || p.price)}</small></span><ArrowRight size={15} /></button>)}{query && !filtered.length && <p>No matching pieces found. Try another search.</p>}</div></section></div>}
    {cartOpen && <div className="overlay cart-overlay" onMouseDown={e => e.target === e.currentTarget && setCartOpen(false)}><aside className="cart-panel"><div className="panel-head"><div><p className="eyebrow dark">YOUR SOFTER PLACE</p><h2>Your bag ({count})</h2></div><button className="icon-button" onClick={() => setCartOpen(false)}><X /></button></div>{!cart.length ? <div className="cart-empty"><ShoppingBag size={36} /><p>Your bag is waiting for something lovely.</p><button className="button burgundy-button" onClick={() => setCartOpen(false)}>Continue shopping</button></div> : <><div className="cart-items">{cart.map(x => <div className="cart-item" key={idOf(x.product)}><img src={imageOf(x.product)} alt="" /><div><h3>{x.product.name}</h3><p>{money(x.product.discountedPrice || x.product.price)}</p><div className="qty"><button onClick={() => setCart(c => c.flatMap(a => idOf(a.product) === idOf(x.product) ? (a.qty > 1 ? [{ ...a, qty: a.qty - 1 }] : []) : [a]))}>−</button><span>{x.qty}</span><button onClick={() => setCart(c => c.map(a => idOf(a.product) === idOf(x.product) ? { ...a, qty: a.qty + 1 } : a))}>+</button><button className="remove" onClick={() => setCart(c => c.filter(a => idOf(a.product) !== idOf(x.product)))}>Remove</button></div></div></div>)}</div><div className="cart-summary"><p><span>Subtotal</span><strong>{money(total)}</strong></p><small>Delivery is calculated by Nile at checkout.</small><button className="button burgundy-button" onClick={() => alert('Checkout is not available until Nile checkout is configured with an authorised publishable key.')}>Continue to checkout <ArrowRight size={16} /></button></div></>}</aside></div>}
  </main>;
}
