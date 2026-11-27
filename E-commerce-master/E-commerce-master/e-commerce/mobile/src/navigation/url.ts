import { useRouter } from './Router';

export interface UrlTarget {
  route: string;
  params?: Record<string, string>;
  external?: string;
}

const sortMap: Record<string, string> = {
  newest: 'latest',
  latest: 'latest',
  popularity: 'popularity',
  'price-asc': 'price-low',
  'price-desc': 'price-high',
  rating: 'rating',
};

export function targetForUrl(url?: string | null): UrlTarget | null {
  if (!url) return null;
  const clean = url.trim();
  if (!clean) return null;
  if (clean.startsWith('http')) return { route: '', external: clean };

  const normalized = clean.startsWith('#/') ? clean.slice(1) : clean;
  const [pathname, search = ''] = normalized.split('?');
  const parts = pathname.split('/').filter(Boolean);
  const query = new URLSearchParams(search);
  const params: Record<string, string> = {};
  query.forEach((value, key) => {
    params[key] = value;
  });

  const shopParams: Record<string, string> = {};
  if (params.q) shopParams.q = params.q;
  if (params.onSale) shopParams.onSale = params.onSale;
  if (params.category) shopParams.category = params.category;
  const sortKey = params.sortBy ?? params.sort;
  if (sortKey) shopParams.sortBy = sortMap[sortKey] ?? sortKey;

  const [head, second, third] = parts;
  switch (head) {
    case 'products':
      return second ? { route: 'product', params: { slug: second } } : { route: 'shop', params: shopParams };
    case 'shop':
      return { route: 'shop', params: shopParams };
    case 'category':
      return second ? { route: 'category', params: { slug: second, ...shopParams } } : { route: 'shop' };
    case 'cart':
      return { route: 'cart' };
    case 'wishlist':
      return { route: 'wishlist' };
    case 'checkout':
      return { route: 'checkout' };
    case 'track-order':
      return { route: 'track-order' };
    case 'about':
      return { route: 'about' };
    case 'contact':
      return { route: 'contact' };
    case 'order-confirmation':
      return second ? { route: 'confirmation', params: { orderId: second } } : null;
    case 'account':
      if (second === 'orders') return third ? { route: 'order', params: { id: third } } : { route: 'orders' };
      if (second === 'addresses') return { route: 'addresses' };
      if (second === 'profile') return { route: 'profile' };
      if (second === 'reviews') return { route: 'my-reviews' };
      return { route: 'account' };
    default:
      return null;
  }
}

export function openUrl(router: ReturnType<typeof useRouter>, url?: string | null) {
  const target = targetForUrl(url);
  if (!target) return;
  if (target.external) {
    if (typeof window !== 'undefined') window.location.href = target.external;
    return;
  }
  router.navigate(target.route, target.params);
}
