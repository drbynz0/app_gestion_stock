const API_BASE = String(window.STOREFRONT_API_BASE || '').replace(/\/+$/, '');
const app = document.querySelector('#app');

const state = {
  shops: [],
  shopsCount: 0,
  shopsNextPage: null,
  shopsLoading: false,
  shopQuery: '',
  shopsRequestId: 0,
  shopSearchTimer: null,
  shop: null,
  products: [],
  productCount: 0,
  productNextPage: null,
  categories: [],
  variants: [],
  productsLoading: false,
  query: '',
  category: 'all',
  variantName: 'all',
  variantValue: 'all',
  sort: 'featured',
  cart: loadCart(),
  consent: loadAnalyticsConsent(),
  modal: null,
  error: '',
  loading: true,
  submitting: false,
  productRequestId: 0,
  searchTimer: null,
};

function loadAnalyticsConsent() {
  try {
    const saved = localStorage.getItem('stockpro-store-analytics-consent-v1');
    return saved === 'accepted' || saved === 'declined' ? saved : 'unknown';
  } catch {
    return 'unknown';
  }
}

function getVisitorId() {
  const key = 'stockpro-store-visitor-session-v1';
  try {
    let value = sessionStorage.getItem(key);
    if (!value) {
      value = createUuid();
      sessionStorage.setItem(key, value);
    }
    return value;
  } catch {
    return createUuid();
  }
}

function createUuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const random = Math.random() * 16 | 0;
    return (character === 'x' ? random : (random & 0x3 | 0x8)).toString(16);
  });
}

function loadCart() {
  try {
    const stored = JSON.parse(localStorage.getItem('stockpro-store-cart-v1') || '[]');
    return Array.isArray(stored) ? stored.filter(item => item && Number.isInteger(item.product_id) && item.product_id > 0 && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 99 && /^[a-z0-9-]{1,100}$/i.test(item.shop_slug || '') && Number.isFinite(Number(item.price)) && Number(item.price) >= 0).slice(0, 100) : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem('stockpro-store-cart-v1', JSON.stringify(state.cart));
  } catch {
    state.error = 'Le panier ne peut pas être enregistré sur cet appareil.';
  }
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function safeImage(value) {
  if (!value) return '';
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(String(value).trim())) {
    return String(value).trim();
  }
  try {
    const url = new URL(value, window.location.href);
    if (url.protocol === 'https:') return url.href;
    if (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)) return url.href;
    if (url.origin === window.location.origin) return url.href;
    return '';
  } catch {
    return '';
  }
}

function money(value, currency = state.shop?.currency || 'MAD') {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '—';
  try {
    return new Intl.NumberFormat('fr-MA', {style: 'currency', currency, maximumFractionDigits: 2}).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

async function api(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: 'omit',
      mode: 'cors',
      signal: controller.signal,
      headers: {'Accept': 'application/json', ...(options.body ? {'Content-Type': 'application/json'} : {}), ...options.headers},
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('Le serveur met trop de temps à répondre. Réessayez.');
    throw new Error('Connexion au serveur impossible. Vérifiez votre connexion puis réessayez.');
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    let message = 'Une erreur est survenue. Réessayez.';
    try {
      const body = await response.json();
      message = body.detail || body.error || Object.values(body).flat()[0] || message;
    } catch { /* use the friendly fallback */ }
    throw new Error(String(message));
  }
  return response.status === 204 ? null : response.json();
}

function emitEvent(slug, eventType, productId) {
  if (state.consent !== 'accepted') return;
  const visitorId = getVisitorId();
  const key = `stockpro-store-visit-${slug}`;
  if (eventType === 'visit') {
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch { /* a visit still works without browser storage */ }
  }
  fetch(`${API_BASE}/storefront/shops/${encodeURIComponent(slug)}/events/`, {
    method: 'POST',
    keepalive: true,
    headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
    body: JSON.stringify({event_type: eventType, visitor_id: visitorId, ...(productId ? {product_id: productId} : {})}),
  }).catch(() => undefined);
}

function icon(name) {
  const icons = {
    bag: '<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    store: '<path d="M3 10h18l-1.2-6H4.2L3 10Z"/><path d="M5 10v10h14V10M9 20v-6h6v6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    box: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8M12 13v9"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.box}</svg>`;
}

function header() {
  return `<header class="topbar"><a class="brand" href="/" data-action="home" aria-label="StockPro, accueil">
    <span class="brand-mark">${icon('store')}</span><span>stock<span class="brand-accent">pro</span></span>
  </a>
  <nav class="top-links" aria-label="Navigation"><span class="trust-note">${icon('shield')} Commande sécurisée par la boutique</span></nav>
  <button class="cart-trigger" data-action="cart" aria-label="Ouvrir le panier, ${cartCount()} article(s)">${icon('bag')}<span>Panier</span><b>${cartCount()}</b></button></header>`;
}

function cartCount() {
  return state.cart.reduce((sum, item) => sum + item.quantity, 0);
}

function renderHome() {
  return `${header()}<main class="page-wrap">
    <section class="hero"><div class="hero-copy"><span class="eyebrow"><i></i> ACHAT DIRECT AUPRÈS DES ENTREPRISES</span>
      <h1>Les bonnes boutiques,<br /><span>au même endroit.</span></h1>
      <p>Parcourez les entreprises disponibles et commandez leurs produits en quelques instants.</p>
      <div class="hero-proof"><span>${icon('shield')} Paiement à la livraison ou au retrait</span><span>${icon('box')} Commande suivie par la boutique</span></div>
    </div><div class="hero-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="hero-cube">${icon('store')}</div><span class="art-tag art-tag-top">Boutiques locales</span><span class="art-tag art-tag-bottom">Simple. Direct. Sûr.</span></div></section>
    <section class="section-head"><div><span class="eyebrow">À DÉCOUVRIR</span><h2>Entreprises disponibles</h2><p>Choisissez une boutique pour voir son catalogue.</p></div><div class="shop-total">${state.shopsCount} boutique${state.shopsCount > 1 ? 's' : ''}</div></section>
    <label class="shop-search">${icon('search')}<input id="shop-search" type="search" value="${escapeHtml(state.shopQuery)}" placeholder="Rechercher une boutique" aria-label="Rechercher une boutique" /></label>
    ${state.error ? errorPanel(state.error) : ''}
    <section class="shop-grid" aria-label="Boutiques">${state.loading ? skeletonShops() : state.shops.length ? state.shops.map(shopCard).join('') : emptyPanel('Aucune boutique disponible pour le moment.', state.shopQuery ? 'Essayez un autre nom ou effacez votre recherche.' : 'Revenez bientôt, de nouvelles boutiques arrivent.')}</section>
    ${state.shopsNextPage ? `<div class="load-more-wrap"><span>${state.shops.length} boutiques affichées sur ${state.shopsCount}</span><button class="secondary-button" data-action="load-more-shops" ${state.shopsLoading ? 'disabled' : ''}>${state.shopsLoading ? 'Chargement…' : 'Afficher plus de boutiques'}</button></div>` : ''}
    <section class="assurance-strip"><span>${icon('shield')} Vos informations restent confidentielles</span><span>${icon('bag')} Aucun paiement en ligne requis</span><span>${icon('store')} Contact direct avec la boutique</span></section>
  </main>${footer()}${modalMarkup()}`;
}

function shopCard(shop) {
  const color = /^#[\da-f]{3}(?:[\da-f]{3}|[\da-f]{5})?$/i.test(shop.primary_color || '') ? shop.primary_color : '#54acbf';
  const image = safeImage(shop.logo_uri);
  return `<button class="shop-card" data-action="open-shop" data-slug="${escapeHtml(shop.slug)}" style="--shop-color:${color}">
    <span class="shop-card-top"><span class="shop-logo">${image ? `<img src="${escapeHtml(image)}" alt="" loading="lazy" />` : icon('store')}</span><span class="shop-arrow">${icon('arrow')}</span></span>
    <span class="shop-name">${escapeHtml(shop.name)}</span><span class="shop-description">${escapeHtml(shop.storefront_description || 'Découvrez le catalogue de cette entreprise.')}</span>
    <span class="shop-card-bottom"><span>${Number(shop.product_count) || 0} produit${Number(shop.product_count) === 1 ? '' : 's'}</span><span class="shop-open">Voir la boutique ${icon('arrow')}</span></span>
  </button>`;
}

function skeletonShops() {
  return Array.from({length: 6}, () => '<div class="skeleton-shop"><i></i><b></b><span></span><span></span></div>').join('');
}

function renderShop() {
  const shop = state.shop;
  const color = /^#[\da-f]{3}(?:[\da-f]{3}|[\da-f]{5})?$/i.test(shop?.primary_color || '') ? shop.primary_color : '#54acbf';
  const categories = [{id: 'all', name: 'Toutes les catégories'}, ...state.categories];
  const selectedVariantObj = state.variants.find(v => v.name === state.variantName);
  const variantValues = selectedVariantObj ? selectedVariantObj.values : [];
  const products = state.products.filter(product => {
    const matchesText = `${product.name} ${product.marque || ''} ${product.code || ''}`.toLowerCase().includes(state.query.toLowerCase());
    if (!matchesText) return false;
    if (state.category !== 'all' && String(product.category_id) !== state.category) return false;
    if (state.variantName !== 'all') {
      const opts = Array.isArray(product.variant_options) ? product.variant_options : [];
      const matchedGroup = opts.find(g => g.name === state.variantName);
      if (!matchedGroup) return false;
      if (state.variantValue !== 'all') {
        const hasVal = (matchedGroup.values || []).some(val => (val.label || val) === state.variantValue);
        if (!hasVal) return false;
      }
    }
    return true;
  });
  products.sort((a, b) => {
    if (state.sort === 'price-asc') return Number(productPrice(a)) - Number(productPrice(b));
    if (state.sort === 'price-desc') return Number(productPrice(b)) - Number(productPrice(a));
    if (state.sort === 'name') return a.name.localeCompare(b.name, 'fr');
    return Number(b.on_promo) - Number(a.on_promo) || a.name.localeCompare(b.name, 'fr');
  });
  const logo = safeImage(shop?.logo_uri);
  return `${header()}<main class="page-wrap shop-page" style="--shop-color:${color}">
    <button class="back-link" data-action="home">← Toutes les boutiques</button>
    <section class="shop-hero"><span class="shop-hero-logo">${logo ? `<img src="${escapeHtml(logo)}" alt="Logo ${escapeHtml(shop?.name)}"/>` : icon('store')}</span><div class="shop-hero-copy"><span class="eyebrow">BOUTIQUE PARTENAIRE</span><h1>${escapeHtml(shop?.name || 'Boutique')}</h1><p>${escapeHtml(shop?.storefront_description || 'Commandez directement auprès de cette entreprise.')}</p><span class="shop-hero-stats">${state.productCount} produits au catalogue <i></i> Commande directement à la boutique</span></div></section>
    <section class="catalog-head"><div><span class="eyebrow">LE CATALOGUE</span><h2>Nos produits <span class="catalog-count">${state.productCount}</span></h2></div><div class="catalog-controls"><label class="search-box">${icon('search')}<input id="product-search" type="search" placeholder="Rechercher un produit" value="${escapeHtml(state.query)}" aria-label="Rechercher un produit" /></label><label class="sort-box"><span>Trier par</span><select id="product-sort" aria-label="Trier les produits"><option value="featured" ${state.sort === 'featured' ? 'selected' : ''}>À la une</option><option value="price-asc" ${state.sort === 'price-asc' ? 'selected' : ''}>Prix croissant</option><option value="price-desc" ${state.sort === 'price-desc' ? 'selected' : ''}>Prix décroissant</option><option value="name" ${state.sort === 'name' ? 'selected' : ''}>Nom</option></select></label></div></section>
    <div class="filter-menus-bar" role="region" aria-label="Filtres du catalogue">
      <label class="menu-filter-btn">
        <span>Catégorie</span>
        <select id="filter-category" aria-label="Filtrer par catégorie">
          ${categories.map(category => `<option value="${escapeHtml(category.id)}" ${String(category.id) === state.category ? 'selected' : ''}>${escapeHtml(category.name)}</option>`).join('')}
        </select>
      </label>
      ${state.variants.length ? `
        <label class="menu-filter-btn">
          <span>Variante</span>
          <select id="filter-variant-name" aria-label="Filtrer par variante">
            <option value="all" ${state.variantName === 'all' ? 'selected' : ''}>Toutes les variantes</option>
            ${state.variants.map(v => `<option value="${escapeHtml(v.name)}" ${v.name === state.variantName ? 'selected' : ''}>${escapeHtml(v.name)}</option>`).join('')}
          </select>
        </label>
      ` : ''}
      ${state.variantName !== 'all' && variantValues.length ? `
        <label class="menu-filter-btn">
          <span>${escapeHtml(state.variantName)}</span>
          <select id="filter-variant-value" aria-label="Filtrer par valeur de variante">
            <option value="all" ${state.variantValue === 'all' ? 'selected' : ''}>Toutes</option>
            ${variantValues.map(val => `<option value="${escapeHtml(val.label)}" ${val.label === state.variantValue ? 'selected' : ''}>${escapeHtml(val.label)}</option>`).join('')}
          </select>
        </label>
      ` : ''}
    </div>
    ${state.error ? errorPanel(state.error) : ''}
    <section class="product-grid">${state.loading || (state.productsLoading && products.length === 0) ? skeletonProducts() : products.length ? products.map(productCard).join('') : emptyPanel('Aucun produit trouvé.', state.query ? 'Essayez un autre terme de recherche.' : 'Cette boutique ajoutera bientôt ses produits.')}</section>
    ${state.productNextPage ? `<div class="load-more-wrap"><span>${state.products.length} produits affichés sur ${state.productCount}</span><button class="secondary-button" data-action="load-more" ${state.productsLoading ? 'disabled' : ''}>${state.productsLoading ? 'Chargement…' : 'Afficher plus de produits'}</button></div>` : ''}
    <p class="privacy-line">Les prix et disponibilités sont confirmés par la boutique au moment de votre commande.</p>
  </main>${footer()}${modalMarkup()}`;
}

function productPrice(product) {
  return product.on_promo && Number(product.promo_price) > 0 ? product.promo_price : product.price;
}

function productImage(product) {
  const main = (product.images || []).find(image => image.is_main) || product.images?.[0];
  return safeImage(main?.url || main?.image || '');
}

function variantSummaryMarkup(product, detailed = false) {
  const opts = Array.isArray(product.variant_options) ? product.variant_options : [];
  if (!opts.length) return '';
  if (!detailed) {
    const colorGroup = opts.find(g => g.name.toLowerCase() === 'couleur');
    const pills = colorGroup
      ? (colorGroup.values || []).slice(0, 5).map(v => `<span class="variant-color-dot" title="${escapeHtml(v.label)}" style="background:${escapeHtml(v.hex || '#6fc6e0')}"></span>`).join('')
      : '';
    const extraCount = opts.length > 1 ? `+${opts.length - 1}` : '';
    return `<div class="product-variants-preview">${pills}<span class="variant-count-tag">${opts.map(g => escapeHtml(g.name)).slice(0, 2).join(' · ')}${extraCount ? ` ${extraCount}` : ''}</span></div>`;
  }
  return `<div class="modal-variants">${opts.map(g => `<div class="modal-variant-group"><b>${escapeHtml(g.name)} :</b><div class="modal-variant-chips">${(g.values || []).map(v => `<span class="modal-variant-chip">${v.hex ? `<i class="variant-color-dot" style="background:${escapeHtml(v.hex)}"></i>` : ''}${escapeHtml(v.label)}</span>`).join('')}</div></div>`).join('')}</div>`;
}

function productCard(product) {
  const image = productImage(product);
  const price = productPrice(product);
  return `<article class="product-card"><button class="product-image" data-action="product" data-id="${product.id}" aria-label="Voir ${escapeHtml(product.name)}">${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)}" loading="lazy" />` : `<span class="image-placeholder">${icon('box')}</span>`}${product.on_promo && Number(product.promo_price) > 0 ? '<span class="sale-tag">PROMO</span>' : ''}</button>
    <div class="product-info"><span class="product-category">${escapeHtml(product.category || 'Catalogue')}</span><button class="product-title" data-action="product" data-id="${product.id}">${escapeHtml(product.name)}</button>${product.marque ? `<span class="product-brand">${escapeHtml(product.marque)}</span>` : ''}${variantSummaryMarkup(product, false)}<div class="product-bottom"><span class="price-wrap">${product.on_promo && Number(product.promo_price) > 0 ? `<span class="old-price">${money(product.price)}</span>` : ''}<span class="price">${money(price)}</span></span><button class="add-button" data-action="add" data-id="${product.id}" ${product.in_stock ? '' : 'disabled'} aria-label="Ajouter ${escapeHtml(product.name)} au panier">${icon('plus')}</button></div><span class="availability ${product.in_stock ? 'available' : ''}"><i></i>${product.in_stock ? 'Disponible' : 'Indisponible'}</span></div>
  </article>`;
}

function skeletonProducts() {
  return Array.from({length: 8}, () => '<div class="skeleton-product"><i></i><b></b><span></span><span></span></div>').join('');
}

function emptyPanel(title, description) {
  return `<div class="empty-panel">${icon('box')}<h3>${escapeHtml(title)}</h3><p>${escapeHtml(description)}</p></div>`;
}

function errorPanel(message) {
  return `<div class="error-panel" role="alert"><span>${escapeHtml(message)}</span><button data-action="retry">Réessayer</button></div>`;
}

function footer() {
  return `<footer class="footer"><a class="brand" href="/" data-action="home"><span class="brand-mark">${icon('store')}</span><span>stock<span class="brand-accent">pro</span></span></a><span>Les commandes sont directement transmises aux boutiques.</span><span class="footer-secure">${icon('shield')} Données protégées</span><button class="privacy-details" data-action="privacy-settings">Confidentialite</button></footer>`;
}

function cartForCurrentShop() {
  return state.cart.filter(item => item.shop_slug === state.shop?.slug);
}

function syncCartWithProducts(slug, products) {
  const productById = new Map(products.map(product => [product.id, product]));
  state.cart = state.cart.map(item => {
    if (item.shop_slug !== slug) return item;
    const product = productById.get(item.product_id);
    if (!product) return item;
    return {
      ...item,
      name: product.name,
      price: productPrice(product),
      currency: state.shop?.currency || item.currency || 'MAD',
      image: productImage(product),
      available: Boolean(product.in_stock),
    };
  });
  saveCart();
}

function cartTotal() {
  return cartForCurrentShop().reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
}

function modalMarkup() {
  if (!state.modal) return '';
  if (state.modal.type === 'product') return productModal(state.modal.product);
  if (state.modal.type === 'cart') return cartModal();
  if (state.modal.type === 'checkout') return checkoutModal();
  if (state.modal.type === 'success') return successModal();
  if (state.modal.type === 'info') return infoModal(state.modal.page);
  return '';
}

function infoModal(page) {
  const isPrivacy = page === 'privacy';
  return `<div class="modal-backdrop" data-action="close-modal"><section class="info-modal" role="dialog" aria-modal="true" aria-labelledby="info-title" data-modal-content>
    <button class="modal-close" data-action="close-modal" aria-label="Fermer">${icon('close')}</button>
    <span class="eyebrow">INFORMATIONS CLIENT</span><h2 id="info-title">${isPrivacy ? 'Confidentialité et données' : 'Conditions de commande'}</h2>
    ${isPrivacy ? `<p>Le panier reste enregistré sur cet appareil. Si vous envoyez une commande, votre nom, votre téléphone et les informations que vous fournissez sont transmis à la boutique choisie pour traiter et confirmer cette commande.</p><p>Les mesures d’audience (visites et consultations de produits) sont facultatives. Si vous les acceptez, un identifiant pseudonyme de session est utilisé pour produire les statistiques de la boutique. Vous pouvez les refuser ou modifier votre choix ici.</p><p>Aucune donnée bancaire n’est demandée ni stockée par ce site. Pour exercer vos droits concernant les informations d’une commande, contactez directement la boutique concernée.</p>
      <div class="consent-actions"><button class="secondary-button" data-action="consent-decline">Refuser les mesures d’audience</button><button class="primary-button" data-action="consent-accept">Accepter les mesures d’audience</button></div>`
      : `<p>Votre envoi constitue une demande de commande transmise à la boutique. Celle-ci vous contactera pour confirmer le stock, le prix final, les frais et délais éventuels, ainsi que les modalités de livraison ou de retrait.</p><p>Aucun paiement n’est prélevé sur ce site. Le paiement et les conditions de retour ou d’annulation sont à confirmer directement avec la boutique avant la remise des produits.</p><p>En validant le formulaire, vous autorisez la boutique choisie à utiliser les coordonnées fournies pour donner suite à votre commande.</p>`}
  </section></div>`;
}

function privacyBannerMarkup() {
  if (state.consent !== 'unknown') return '';
  return `<aside class="privacy-banner" role="region" aria-label="Choix des mesures d’audience"><div><b>Votre confidentialité</b><p>Les mesures d’audience sont facultatives. Votre panier reste disponible même si vous les refusez.</p><button class="privacy-details" data-action="info" data-page="privacy">En savoir plus</button></div><div class="consent-actions"><button class="secondary-button" data-action="consent-decline">Refuser</button><button class="primary-button" data-action="consent-accept">Accepter</button></div></aside>`;
}

function productModal(product) {
  if (!product) return '';
  const image = productImage(product);
  return `<div class="modal-backdrop" data-action="close-modal"><section class="product-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(product.name)}" data-modal-content>
    <button class="modal-close" data-action="close-modal" aria-label="Fermer">${icon('close')}</button><div class="modal-product-image">${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)}" />` : `<span class="image-placeholder">${icon('box')}</span>`}</div>
    <div class="modal-product-info"><span class="eyebrow">${escapeHtml(product.category || 'PRODUIT')}</span><h2>${escapeHtml(product.name)}</h2>${product.marque ? `<p class="product-brand">${escapeHtml(product.marque)}</p>` : ''}<p>${escapeHtml(product.description || 'Produit proposé par cette boutique.')}</p>${variantSummaryMarkup(product, true)}<div class="modal-price">${product.on_promo && Number(product.promo_price) > 0 ? `<span class="old-price">${money(product.price)}</span>` : ''}${money(productPrice(product))}</div><span class="availability ${product.in_stock ? 'available' : ''}"><i></i>${product.in_stock ? 'Disponible' : 'Indisponible'}</span><button class="primary-button" data-action="add" data-id="${product.id}" ${product.in_stock ? '' : 'disabled'}>Ajouter au panier ${icon('arrow')}</button></div>
  </section></div>`;
}

function cartModal() {
  const items = cartForCurrentShop();
  const unavailable = items.some(item => item.available === false);
  return `<div class="modal-backdrop" data-action="close-modal"><aside class="cart-drawer" role="dialog" aria-modal="true" aria-label="Votre panier" data-modal-content>
    <div class="drawer-head"><div><span class="eyebrow">VOTRE SÉLECTION</span><h2>Panier</h2></div><button class="modal-close" data-action="close-modal" aria-label="Fermer">${icon('close')}</button></div>
    ${items.length ? `<div class="cart-lines">${items.map(item => `<div class="cart-line"><div class="cart-line-image">${item.image ? `<img src="${escapeHtml(item.image)}" alt=""/>` : icon('box')}</div><div class="cart-line-main"><b>${escapeHtml(item.name)}</b><span>${money(item.price, item.currency)}</span>${item.available === false ? '<span class="cart-unavailable">Indisponible actuellement · retirez cet article pour continuer.</span>' : ''}<div class="quantity-control"><button data-action="decrease" data-id="${item.product_id}" aria-label="Retirer une unité">${icon('minus')}</button><span>${item.quantity}</span><button data-action="increase" data-id="${item.product_id}" aria-label="Ajouter une unité">${icon('plus')}</button></div></div><button class="remove-line" data-action="remove" data-id="${item.product_id}" aria-label="Supprimer ${escapeHtml(item.name)}">${icon('close')}</button></div>`).join('')}</div>
      <div class="cart-total"><span>Total estimé</span><b>${money(cartTotal())}</b><small>Le prix est recalculé par la boutique au moment de la commande.</small></div><button class="primary-button checkout-button" data-action="checkout" ${unavailable ? 'disabled' : ''}>${unavailable ? 'Vérifiez votre panier' : 'Continuer la commande'} ${icon('arrow')}</button><div class="payment-note">${icon('shield')} Aucun paiement en ligne demandé</div>`
      : `${emptyPanel('Votre panier est vide.', 'Ajoutez des produits de cette boutique pour commencer.')}<button class="secondary-button" data-action="close-modal">Continuer mes achats</button>`}
  </aside></div>`;
}

function checkoutModal() {
  const items = cartForCurrentShop();
  return `<div class="modal-backdrop" data-action="close-modal"><section class="checkout-modal" role="dialog" aria-modal="true" aria-label="Finaliser la commande" data-modal-content>
    <div class="drawer-head"><div><span class="eyebrow">DERNIÈRE ÉTAPE</span><h2>Vos coordonnées</h2></div><button class="modal-close" data-action="close-modal" aria-label="Fermer">${icon('close')}</button></div>
    <p class="checkout-intro">La boutique vous contactera pour confirmer votre commande et le mode de retrait ou de livraison.</p>
    <form id="checkout-form" class="checkout-form">
      <label>Nom complet<input name="customer_name" autocomplete="name" maxlength="255" required placeholder="Votre nom" /></label>
      <label>Téléphone<input name="phone" type="tel" autocomplete="tel" maxlength="30" required placeholder="06 00 00 00 00" /></label>
      <label>Email <span>(facultatif)</span><input name="email" type="email" autocomplete="email" maxlength="254" placeholder="vous@exemple.com" /></label>
      <label>Mode de réception<select name="fulfillment_method" id="fulfillment-method" required><option value="delivery">Livraison (modalités confirmées par la boutique)</option><option value="pickup">Retrait en boutique</option></select></label>
      <label>Adresse ou lieu de retrait <span>(facultatif)</span><textarea id="checkout-address" name="address" autocomplete="street-address" maxlength="600" rows="2" placeholder="Quartier, ville ou retrait en boutique"></textarea></label>
      <label>Note pour la boutique <span>(facultatif)</span><textarea name="note" maxlength="1000" rows="2" placeholder="Précision sur votre commande"></textarea></label>
      <label class="terms-check"><input name="accept_terms" type="checkbox" required /><span>J’accepte les <button type="button" data-action="info" data-page="terms">conditions de commande</button> et autorise la transmission de mes coordonnées à cette boutique.</span></label>
      <button class="privacy-details checkout-privacy-link" type="button" data-action="info" data-page="privacy">Lire les informations de confidentialité</button>
      <div class="checkout-summary"><span>${items.length} produit${items.length > 1 ? 's' : ''}</span><b>${money(cartTotal())}</b></div>
      <p class="form-error" id="checkout-error" role="alert"></p>
      <button class="primary-button" type="submit" ${state.submitting ? 'disabled' : ''}>${state.submitting ? 'Transmission en cours…' : 'Envoyer ma commande'} ${icon('arrow')}</button>
      <small class="privacy-note">En envoyant cette commande, vos coordonnées sont transmises à ${escapeHtml(state.shop?.name || 'la boutique')} pour la traiter. Aucun paiement ne sera prélevé en ligne.</small>
    </form>
  </section></div>`;
}

function successModal() {
  return `<div class="modal-backdrop"><section class="success-modal" role="dialog" aria-modal="true" aria-label="Commande transmise">
    <span class="success-icon">✓</span><span class="eyebrow">COMMANDE TRANSMISE</span><h2>Merci, ${escapeHtml(state.modal.customerName)}.</h2><p>${escapeHtml(state.shop?.name || 'La boutique')} a bien reçu votre demande.</p><div class="order-reference"><span>Numéro de commande</span><b>${escapeHtml(state.modal.order.order_number)}</b></div><p class="success-total">Total estimé · <strong>${money(state.modal.order.total, state.modal.order.currency)}</strong></p><p class="success-note">La boutique vous contactera pour confirmer les disponibilités et les modalités de retrait ou de livraison.</p><button class="primary-button" data-action="home">Retour aux boutiques ${icon('arrow')}</button>
  </section></div>`;
}

function render() {
  document.documentElement.style.setProperty('--shop-color', state.shop?.primary_color || '#54acbf');
  const isShopPage = new URLSearchParams(location.search).has('shop');
  app.innerHTML = `${isShopPage ? renderShop() : renderHome()}${privacyBannerMarkup()}`;
  if (state.shop) {
    document.title = `${state.shop.name} · Boutique StockPro`;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = state.shop.storefront_description || `Découvrez le catalogue de ${state.shop.name}.`;
  } else {
    document.title = 'Les boutiques · StockPro';
  }
  if (state.modal?.type === 'checkout') {
    const error = document.querySelector('#checkout-error');
    if (error) error.textContent = state.modal.error || '';
    updateFulfillmentFields();
  }
}

function updateFulfillmentFields() {
  const method = document.querySelector('#fulfillment-method')?.value;
  const address = document.querySelector('#checkout-address');
  if (!address) return;
  const required = method === 'delivery';
  address.required = required;
  address.placeholder = required ? 'Adresse complète, quartier et ville' : 'Facultatif pour un retrait en boutique';
  const hint = address.closest('label')?.querySelector('span');
  if (hint) hint.textContent = required ? '(requis pour la livraison)' : '(facultatif)';
}

async function loadShops(page = 1, append = false) {
  const requestId = ++state.shopsRequestId;
  state.loading = !append;
  state.shopsLoading = true;
  state.error = '';
  if (!append) {
    state.productRequestId += 1;
    state.productsLoading = false;
    state.shop = null;
    state.products = [];
    state.productCount = 0;
    state.productNextPage = null;
    state.categories = [];
    state.shops = [];
    state.shopsCount = 0;
    state.shopsNextPage = null;
  }
  render();
  try {
    const params = new URLSearchParams({page: String(page), page_size: '24'});
    if (state.shopQuery.trim()) params.set('q', state.shopQuery.trim().slice(0, 100));
    const result = await api(`/storefront/shops/?${params.toString()}`);
    if (requestId !== state.shopsRequestId) return;
    if (!Array.isArray(result.results)) throw new Error('Réponse de boutiques invalide.');
    state.shops = append ? [...state.shops, ...result.results] : result.results;
    state.shopsCount = Number(result.count) || 0;
    state.shopsNextPage = result.next ? page + 1 : null;
  } catch (error) {
    if (requestId === state.shopsRequestId) state.error = `${error.message} Vérifiez que le site peut joindre le serveur.`;
  } finally {
    if (requestId === state.shopsRequestId) {
      state.loading = false;
      state.shopsLoading = false;
      render();
    }
  }
}

async function loadShopProducts({page = 1, append = false} = {}) {
  const slug = state.shop?.slug;
  if (!slug) return;
  const requestId = ++state.productRequestId;
  const params = new URLSearchParams({page: String(page), page_size: '24', sort: state.sort.replace(/-/g, '_')});
  if (state.query.trim()) params.set('q', state.query.trim().slice(0, 100));
  if (state.category !== 'all') params.set('category', state.category);
  if (state.variantName !== 'all') params.set('variant_name', state.variantName);
  if (state.variantValue !== 'all') params.set('variant_value', state.variantValue);
  state.productsLoading = true;
  if (!append) {
    state.products = [];
    state.productCount = 0;
    state.productNextPage = null;
  }
  state.error = '';
  render();
  try {
    const result = await api(`/storefront/shops/${encodeURIComponent(slug)}/products/?${params.toString()}`);
    if (requestId !== state.productRequestId || state.shop?.slug !== slug) return;
    if (!Array.isArray(result.results)) throw new Error('Réponse de catalogue invalide.');
    state.products = append ? [...state.products, ...result.results] : result.results;
    state.productCount = Number(result.count) || 0;
    state.productNextPage = result.next ? page + 1 : null;
    syncCartWithProducts(slug, result.results);
  } catch (error) {
    if (requestId === state.productRequestId) state.error = error.message || 'Impossible de charger les produits.';
  } finally {
    if (requestId === state.productRequestId) {
      state.productsLoading = false;
      render();
    }
  }
}

async function openShop(slug) {
  if (state.cart.some(item => item.shop_slug !== slug)) {
    if (!window.confirm('Changer de boutique videra le panier actuel. Continuer ?')) return;
    state.cart = state.cart.filter(item => item.shop_slug === slug);
    saveCart();
  }
  history.pushState({}, '', `/?shop=${encodeURIComponent(slug)}`);
  state.productRequestId += 1;
  state.productsLoading = false;
  state.shop = null;
  state.products = [];
  state.query = '';
  state.category = 'all';
  state.variantName = 'all';
  state.variantValue = 'all';
  state.variants = [];
  state.sort = 'featured';
  state.loading = true;
  state.error = '';
  state.modal = null;
  render();
  try {
    const [shop, categories, variants] = await Promise.all([
      api(`/storefront/shops/${encodeURIComponent(slug)}/`),
      api(`/storefront/shops/${encodeURIComponent(slug)}/categories/`),
      api(`/storefront/shops/${encodeURIComponent(slug)}/variants/`).catch(() => []),
    ]);
    state.shop = shop;
    state.categories = Array.isArray(categories) ? categories : [];
    state.variants = Array.isArray(variants) ? variants : [];
    state.loading = false;
    render();
    await loadShopProducts({page: 1});
    emitEvent(slug, 'visit');
  } catch (error) {
    state.error = error.message || 'Cette boutique est introuvable ou temporairement indisponible.';
  } finally {
    state.loading = false;
    render();
  }
}

function goHome() {
  history.pushState({}, '', '/');
  state.productRequestId += 1;
  state.productsLoading = false;
  state.modal = null;
  state.error = '';
  state.loading = false;
  state.shop = null;
  state.products = [];
  state.productCount = 0;
  state.productNextPage = null;
  state.categories = [];
  render();
}

function openProduct(id) {
  const product = state.products.find(item => item.id === Number(id));
  if (!product) return;
  state.modal = {type: 'product', product};
  emitEvent(state.shop.slug, 'product_view', product.id);
  render();
}

function addToCart(id) {
  const product = state.products.find(item => item.id === Number(id));
  if (!product || !product.in_stock || !state.shop) return;
  if (state.cart.some(item => item.shop_slug !== state.shop.slug)) {
    if (!window.confirm('Votre panier contient des produits d’une autre boutique. Le vider pour continuer ?')) return;
    state.cart = [];
  }
  const current = state.cart.find(item => item.product_id === product.id && item.shop_slug === state.shop.slug);
  if (current) current.quantity = Math.min(99, current.quantity + 1);
  else state.cart.push({
    product_id: product.id,
    shop_slug: state.shop.slug,
    name: product.name,
    price: productPrice(product),
    currency: state.shop.currency,
    image: productImage(product),
    quantity: 1,
  });
  saveCart();
  state.modal = {type: 'cart'};
  render();
}

function changeQuantity(id, amount) {
  const item = state.cart.find(line => line.product_id === Number(id) && line.shop_slug === state.shop?.slug);
  if (!item) return;
  item.quantity += amount;
  if (item.quantity <= 0) state.cart = state.cart.filter(line => line !== item);
  else item.quantity = Math.min(99, item.quantity);
  saveCart();
  render();
}

async function submitOrder(form) {
  const items = cartForCurrentShop();
  if (!state.shop || !items.length || state.submitting) return;
  const data = new FormData(form);
  const customerName = String(data.get('customer_name') || '').trim();
  const phone = String(data.get('phone') || '').trim();
  if (!customerName || !phone) return;
  state.submitting = true;
  state.modal.error = '';
  render();
  try {
    const order = await api(`/storefront/shops/${encodeURIComponent(state.shop.slug)}/orders/`, {
      method: 'POST',
      body: JSON.stringify({
        ...(state.consent === 'accepted' ? {visitor_id: getVisitorId()} : {}),
        customer_name: customerName,
        phone,
        email: String(data.get('email') || '').trim(),
        address: String(data.get('address') || '').trim(),
        fulfillment_method: String(data.get('fulfillment_method') || ''),
        accept_terms: data.get('accept_terms') === 'on',
        note: String(data.get('note') || '').trim(),
        items: items.map(item => ({product_id: item.product_id, quantity: item.quantity})),
      }),
    });
    state.cart = state.cart.filter(item => item.shop_slug !== state.shop.slug);
    saveCart();
    state.modal = {type: 'success', order, customerName};
  } catch (error) {
    state.modal = {type: 'checkout', error: error.message || 'La commande n’a pas pu être envoyée. Vérifiez le panier et réessayez.'};
  } finally {
    state.submitting = false;
    render();
  }
}

app.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) {
  if (event.target.closest('[data-modal-content]')) return;
  if (state.modal && event.target.classList.contains('modal-backdrop')) {
    state.modal = null;
    render();
  }
  return;
  }
  if (button.classList.contains('modal-backdrop') && event.target.closest('[data-modal-content]')) return;
  const action = button.dataset.action;
  if (button.tagName === 'A') event.preventDefault();
  if (action === 'home') goHome();
  if (action === 'open-shop') openShop(button.dataset.slug);
  if (action === 'product') openProduct(button.dataset.id);
  if (action === 'add') addToCart(button.dataset.id);
  if (action === 'cart') {
    const savedShop = state.shop?.slug || state.cart[0]?.shop_slug;
    if (!state.shop && savedShop) {
      void openShop(savedShop).then(() => {
        if (state.shop?.slug === savedShop) {
          state.modal = {type: 'cart'};
          render();
        }
      });
    } else {
      state.modal = {type: 'cart'};
      render();
    }
  }
  if (action === 'close-modal') { state.modal = null; render(); }
  if (action === 'info') { state.modal = {type: 'info', page: button.dataset.page}; render(); }
  if (action === 'privacy-settings') { state.modal = {type: 'info', page: 'privacy'}; render(); }
  if (action === 'consent-accept' || action === 'consent-decline') {
    state.consent = action === 'consent-accept' ? 'accepted' : 'declined';
    try { localStorage.setItem('stockpro-store-analytics-consent-v1', state.consent); } catch { /* the choice remains valid for this page session */ }
    state.modal = null;
    if (state.consent === 'accepted' && state.shop) emitEvent(state.shop.slug, 'visit');
    render();
  }
  if (action === 'checkout' && cartForCurrentShop().length) { state.modal = {type: 'checkout', error: ''}; render(); }
  if (action === 'increase') changeQuantity(button.dataset.id, 1);
  if (action === 'decrease') changeQuantity(button.dataset.id, -1);
  if (action === 'remove') {
    state.cart = state.cart.filter(item => !(item.product_id === Number(button.dataset.id) && item.shop_slug === state.shop?.slug));
    saveCart(); render();
  }
  if (action === 'category') {
    state.category = button.dataset.category;
    void loadShopProducts({page: 1});
  }
  if (action === 'load-more' && state.productNextPage) void loadShopProducts({page: state.productNextPage, append: true});
  if (action === 'load-more-shops' && state.shopsNextPage) void loadShops(state.shopsNextPage, true);
  if (action === 'retry') {
    const slug = new URLSearchParams(location.search).get('shop');
    slug ? openShop(slug) : loadShops();
  }
});

app.addEventListener('input', event => {
  if (event.target.id === 'shop-search') {
    state.shopQuery = event.target.value;
    const selectionStart = event.target.selectionStart;
    render();
    const input = document.querySelector('#shop-search');
    input?.focus();
    input?.setSelectionRange(selectionStart, selectionStart);
    clearTimeout(state.shopSearchTimer);
    state.shopSearchTimer = setTimeout(() => void loadShops(1), 320);
    return;
  }
  if (event.target.id !== 'product-search') return;
  state.query = event.target.value;
  const selectionStart = event.target.selectionStart;
  render();
  const input = document.querySelector('#product-search');
  input?.focus();
  input?.setSelectionRange(selectionStart, selectionStart);
  clearTimeout(state.searchTimer);
  state.searchTimer = setTimeout(() => void loadShopProducts({page: 1}), 320);
});

app.addEventListener('change', event => {
  if (event.target.id === 'fulfillment-method') updateFulfillmentFields();
  if (event.target.id === 'product-sort') {
    state.sort = event.target.value;
    void loadShopProducts({page: 1});
  }
  if (event.target.id === 'filter-category') {
    state.category = event.target.value;
    void loadShopProducts({page: 1});
  }
  if (event.target.id === 'filter-variant-name') {
    state.variantName = event.target.value;
    state.variantValue = 'all';
    void loadShopProducts({page: 1});
  }
  if (event.target.id === 'filter-variant-value') {
    state.variantValue = event.target.value;
    void loadShopProducts({page: 1});
  }
});

app.addEventListener('submit', event => {
  if (event.target.id !== 'checkout-form') return;
  event.preventDefault();
  void submitOrder(event.target);
});

window.addEventListener('popstate', () => {
  state.modal = null;
  const slug = new URLSearchParams(location.search).get('shop');
  if (slug) void openShopFromHistory(slug);
  else void loadShops();
});

window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && state.modal) {
    state.modal = null;
    render();
  }
});

async function openShopFromHistory(slug) {
  state.productRequestId += 1;
  state.productsLoading = false;
  state.loading = true;
  state.error = '';
  state.shop = null;
  state.products = [];
  state.productCount = 0;
  state.productNextPage = null;
  state.categories = [];
  state.variants = [];
  state.query = '';
  state.category = 'all';
  state.variantName = 'all';
  state.variantValue = 'all';
  state.sort = 'featured';
  render();
  try {
    const [shop, categories, variants] = await Promise.all([
      api(`/storefront/shops/${encodeURIComponent(slug)}/`),
      api(`/storefront/shops/${encodeURIComponent(slug)}/categories/`),
      api(`/storefront/shops/${encodeURIComponent(slug)}/variants/`).catch(() => []),
    ]);
    state.shop = shop;
    state.categories = Array.isArray(categories) ? categories : [];
    state.variants = Array.isArray(variants) ? variants : [];
    state.loading = false;
    render();
    await loadShopProducts({page: 1});
    emitEvent(slug, 'visit');
  } catch (error) {
    state.error = error.message;
  } finally {
    state.loading = false;
    render();
  }
}

const initialSlug = new URLSearchParams(location.search).get('shop');
if (initialSlug) void openShopFromHistory(initialSlug);
else void loadShops();
