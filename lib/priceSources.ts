/**
 * Additional price and retailer data sources.
 * Used by searchNAWineProducts to add multi-retailer prices without changing UI/layout.
 */

import type { Product, RetailerLink } from "@/lib/products";

// NA keyword check (mirrors products.ts)
const NA_KEYWORDS = [
  "non-alcoholic", "non alcoholic", "nonalcoholic", "dealcoholized",
  "de-alcoholized", "alcohol-free", "alcohol free", "0.0%", "0%", "zero alcohol",
  "no alcohol", "na wine", "n/a wine", "alcohol removed", "alcohol-removed",
];
function isNA(text: string): boolean {
  const t = text.toLowerCase();
  return NA_KEYWORDS.some((kw) => t.includes(kw));
}

// Build a Product with retailers; qualityScore can be set by caller
export function buildProductFromOffers(opts: {
  id: string;
  name: string;
  brand: string | null;
  image: string | null;
  description: string | null;
  source: string;
  sourceUrl: string | null;
  retailers: RetailerLink[];
  rating?: number | null;
  reviewCount?: number | null;
  storeLocatorUrl?: string | null;
}): Product {
  const price = opts.retailers.some((r) => r.price != null)
    ? Math.min(...opts.retailers.map((r) => r.price ?? Infinity))
    : null;
  return {
    id: opts.id,
    name: opts.name,
    brand: opts.brand ?? null,
    image: opts.image ?? null,
    alcoholContent: null,
    description: opts.description ?? null,
    source: opts.source,
    sourceUrl: opts.sourceUrl,
    price,
    currency: "USD",
    rating: opts.rating ?? null,
    reviewCount: opts.reviewCount ?? null,
    inStock: null,
    wineType: null,
    qualityScore: null,
    retailers: opts.retailers,
    storeLocatorUrl: opts.storeLocatorUrl ?? null,
    city: null,
    state: null,
    countryName: null,
    stores: null,
  };
}

// ============================================
// PricesAPI (pricesapi.io) – search + offers
// ============================================

interface PricesAPISearchResult {
  id: string;
  title?: string;
  image?: string;
  offerCount?: number;
}
interface PricesAPIOffer {
  seller?: string;
  seller_url?: string;
  price?: number;
  currency?: string;
  url?: string;
  productTitle?: string;
  stock?: string;
  rating?: number;
  reviewCount?: number;
}
interface PricesAPISearchResponse {
  success?: boolean;
  data?: {
    results?: PricesAPISearchResult[];
    total?: number;
  };
}
interface PricesAPIOffersResponse {
  success?: boolean;
  data?: {
    id?: string;
    title?: string;
    image?: string;
    offers?: PricesAPIOffer[];
  };
}

export async function searchPricesAPI(
  query: string,
  apiKey: string | undefined
): Promise<Product[]> {
  if (!apiKey) return [];
  const base = "https://api.pricesapi.io/api/v1";
  const searchUrl = `${base}/products/search?q=${encodeURIComponent(query)}&limit=10`;
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 12000);
    const searchRes = await fetch(searchUrl, {
      headers: { "x-api-key": apiKey },
      signal: controller.signal,
    });
    clearTimeout(t);
    if (!searchRes.ok) return [];
    const searchData: PricesAPISearchResponse = await searchRes.json();
    const results = searchData.data?.results ?? [];
    const naResults = results.filter((r) => isNA(r.title ?? ""));
    const toFetch = naResults.slice(0, 3);
    const products: Product[] = [];
    for (const r of toFetch) {
      try {
        const offersUrl = `${base}/products/${r.id}/offers?country=us`;
        const offerRes = await fetch(offersUrl, {
          headers: { "x-api-key": apiKey },
          signal: controller.signal,
        });
        if (!offerRes.ok) continue;
        const offerData: PricesAPIOffersResponse = await offerRes.json();
        const offers = offerData.data?.offers ?? [];
        const retailers: RetailerLink[] = offers.map((o) => ({
          retailerName: o.seller ?? "Unknown",
          url: o.url ?? "",
          price: typeof o.price === "number" ? o.price : null,
        }));
        if (retailers.length === 0) continue;
        products.push(
          buildProductFromOffers({
            id: `pricesapi-${r.id}`,
            name: offerData.data?.title ?? r.title ?? "Unknown",
            brand: null,
            image: offerData.data?.image ?? undefined,
            description: null,
            source: "PricesAPI",
            sourceUrl: retailers[0]?.url ?? null,
            retailers,
          })
        );
      } catch {
        // skip this product
      }
    }
    return products;
  } catch {
    return [];
  }
}

// ============================================
// RapidAPI Price Comparison (price-comparison1)
// Amazon, eBay, Target, Walmart, Google – multi-offer per product
// ============================================

interface PriceComparisonOffer {
  shop_name?: string;
  seller?: string;
  price?: number | string;
  url?: string;
  currency?: string;
}
interface PriceComparisonProduct {
  name?: string;
  title?: string;
  product_name?: string;
  brand?: string;
  image?: string;
  main_image?: string;
  offers?: PriceComparisonOffer[];
  sellers?: PriceComparisonOffer[];
  id?: string;
}
interface PriceComparisonResponse {
  products?: PriceComparisonProduct[];
  data?: PriceComparisonProduct[];
  results?: PriceComparisonProduct[];
}

export async function searchRapidAPIPriceComparison(
  query: string,
  apiKey: string | undefined
): Promise<Product[]> {
  if (!apiKey) return [];
  // Price Comparison API on RapidAPI – multi-retailer
  const url = `https://price-comparison1.p.rapidapi.com/search?query=${encodeURIComponent(query)}`;
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url, {
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "price-comparison1.p.rapidapi.com",
      },
      signal: controller.signal,
    });
    clearTimeout(t);
    if (!res.ok) return [];
    const data: PriceComparisonResponse = await res.json();
    const list = data.products ?? data.data ?? data.results ?? [];
    const products: Product[] = [];
    for (const p of list) {
      const name = p.name ?? p.title ?? p.product_name ?? "";
      if (!name || !isNA(name)) continue;
      const offers = p.offers ?? p.sellers ?? [];
      const retailers: RetailerLink[] = offers.map((o) => ({
        retailerName: o.shop_name ?? o.seller ?? "Unknown",
        url: o.url ?? "",
        price: typeof o.price === "number" ? o.price : typeof o.price === "string" ? parseFloat(o.price) : null,
      }));
      if (retailers.length === 0) continue;
      products.push(
        buildProductFromOffers({
          id: `pricecomp-${p.id ?? Math.random().toString(36).slice(2, 9)}`,
          name,
          brand: p.brand ?? null,
          image: p.image ?? p.main_image ?? undefined,
          description: null,
          source: "Price Comparison",
          sourceUrl: retailers[0]?.url ?? null,
          retailers,
        })
      );
    }
    return products;
  } catch {
    return [];
  }
}

// ============================================
// Wine-Searcher (optional – when you have API access)
// ============================================

interface WineSearcherOffer {
  retailerName?: string;
  retailer_name?: string;
  url?: string;
  price?: number;
  shop_name?: string;
}
interface WineSearcherItem {
  name?: string;
  wine_name?: string;
  brand?: string;
  image?: string;
  offers?: WineSearcherOffer[];
  retailers?: WineSearcherOffer[];
}

export async function searchWineSearcher(
  query: string,
  apiKey: string | undefined,
  baseUrl: string | undefined
): Promise<Product[]> {
  if (!apiKey) return [];
  const base = (baseUrl ?? "https://api.wine-searcher.com").replace(/\/$/, "");
  const url = `${base}/search?q=${encodeURIComponent(query)}`;
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url, {
      headers: { "Authorization": `Bearer ${apiKey}`, "Accept": "application/json" },
      signal: controller.signal,
    });
    clearTimeout(t);
    if (!res.ok) return [];
    const json = await res.json();
    const items: WineSearcherItem[] = Array.isArray(json) ? json : json.results ?? json.data ?? json.products ?? [];
    const products: Product[] = [];
    for (const item of items) {
      const name = item.name ?? item.wine_name ?? "";
      if (!name || !isNA(name)) continue;
      const offers = item.offers ?? item.retailers ?? [];
      const retailers: RetailerLink[] = offers.map((o) => ({
        retailerName: o.retailerName ?? o.retailer_name ?? o.shop_name ?? "Unknown",
        url: o.url ?? "",
        price: typeof o.price === "number" ? o.price : null,
      }));
      products.push(
        buildProductFromOffers({
          id: `winesearcher-${Math.random().toString(36).slice(2, 11)}`,
          name,
          brand: item.brand ?? null,
          image: item.image ?? undefined,
          description: null,
          source: "Wine-Searcher",
          sourceUrl: retailers[0]?.url ?? null,
          retailers: retailers.length ? retailers : [{ retailerName: "Wine-Searcher", url: url, price: null }],
        })
      );
    }
    return products;
  } catch {
    return [];
  }
}

// ============================================
// Price API (priceapi.com) – keyword search, async job then offers
// ============================================

interface PriceAPIJobResponse {
  job_id?: string;
  status?: string;
  requested?: number;
}
interface PriceAPIJobStatus {
  job_id?: string;
  status?: string;
  progress?: number;
}
interface PriceAPIOffer {
  shop_name?: string;
  price?: string;
  currency?: string;
  price_with_shipping?: string;
  url?: string;
}
interface PriceAPIProduct {
  success?: boolean;
  name?: string;
  brand_name?: string;
  url?: string;
  offers?: PriceAPIOffer[];
}
interface PriceAPIResultsResponse {
  products?: PriceAPIProduct[];
}

export async function searchPriceAPI(
  query: string,
  token: string | undefined
): Promise<Product[]> {
  if (!token) return [];
  const maxWaitMs = 22000;
  const pollIntervalMs = 2000;
  try {
    const createRes = await fetch("https://api.priceapi.com/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        token,
        source: "google-shopping",
        country: "us",
        key: "keyword",
        value: query,
      }),
    });
    if (!createRes.ok) return [];
    const createData: PriceAPIJobResponse = await createRes.json();
    const jobId = createData.job_id;
    if (!jobId) return [];
    const deadline = Date.now() + maxWaitMs;
    let status: string = createData.status ?? "new";
    while (status !== "finished" && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, pollIntervalMs));
      const statusRes = await fetch(`https://api.priceapi.com/jobs/${jobId}?token=${encodeURIComponent(token)}`);
      if (!statusRes.ok) break;
      const statusData: PriceAPIJobStatus = await statusRes.json();
      status = statusData.status ?? status;
    }
    if (status !== "finished") return [];
    const resultsRes = await fetch(`https://api.priceapi.com/products/bulk/${jobId}?token=${encodeURIComponent(token)}`);
    if (!resultsRes.ok) return [];
    const resultsData: PriceAPIResultsResponse = await resultsRes.json();
    const products: Product[] = [];
    const list = resultsData.products ?? [];
    for (const p of list) {
      if (p.success === false || !p.name) continue;
      if (!isNA(p.name)) continue;
      const offers = p.offers ?? [];
      const retailers: RetailerLink[] = offers.map((o) => ({
        retailerName: o.shop_name ?? "Unknown",
        url: o.url ?? "",
        price: o.price != null ? parseFloat(String(o.price)) : null,
      }));
      products.push(
        buildProductFromOffers({
          id: `priceapi-${Math.random().toString(36).slice(2, 11)}`,
          name: p.name,
          brand: p.brand_name ?? null,
          image: null,
          description: null,
          source: "Price API",
          sourceUrl: p.url ?? retailers[0]?.url ?? null,
          retailers: retailers.length ? retailers : [],
        })
      );
    }
    return products;
  } catch {
    return [];
  }
}

// ============================================
// Retailer-specific: Amazon & Target (same RapidAPI, different store)
// ============================================

interface RapidAPIProduct {
  product_id?: string;
  title?: string;
  product_title?: string;
  brand?: string;
  main_image?: string;
  product_main_image?: string;
  images?: string[];
  description?: string;
  price?: number;
  product_price?: number;
  currency?: string;
  rating?: number;
  product_rating?: number;
  reviews?: number;
  product_num_reviews?: number;
  in_stock?: boolean;
  availability_status?: string;
  url?: string;
  product_url?: string;
}
interface RapidAPIResponse {
  products?: RapidAPIProduct[];
  data?: RapidAPIProduct[];
  results?: RapidAPIProduct[];
}

function isNonAlcoholicProduct(
  name: string,
  description: string | null
): boolean {
  const t = `${name} ${description ?? ""}`.toLowerCase();
  return NA_KEYWORDS.some((kw) => t.includes(kw));
}

export async function searchAmazonRapidAPI(
  query: string,
  apiKey: string | undefined
): Promise<Product[]> {
  if (!apiKey) return [];
  const url = `https://real-time-product-search.p.rapidapi.com/search?q=${encodeURIComponent(query)}&country=us&language=en&store=amazon&limit=15`;
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url, {
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "real-time-product-search.p.rapidapi.com",
      },
      signal: controller.signal,
    });
    clearTimeout(t);
    if (!res.ok) return [];
    const data: RapidAPIResponse = await res.json();
    const list = data.products ?? data.data ?? data.results ?? [];
    return list
      .filter((p) => p.title || p.product_title)
      .filter((p) => isNonAlcoholicProduct(p.title ?? p.product_title ?? "", p.description ?? null))
      .map((p) => {
        const name = p.title ?? p.product_title ?? "Unknown Product";
        const price = p.price ?? p.product_price ?? null;
        const retailers: RetailerLink[] = [
          { retailerName: "Amazon", url: p.url ?? p.product_url ?? "", price },
        ];
        return buildProductFromOffers({
          id: `amazon-${p.product_id ?? Math.random().toString(36).slice(2, 9)}`,
          name,
          brand: p.brand ?? null,
          image: p.main_image ?? p.product_main_image ?? p.images?.[0] ?? undefined,
          description: p.description ?? null,
          source: "Amazon",
          sourceUrl: p.url ?? p.product_url ?? null,
          retailers,
          rating: p.rating ?? p.product_rating ?? null,
          reviewCount: p.reviews ?? p.product_num_reviews ?? null,
        });
      });
  } catch {
    return [];
  }
}

export async function searchTargetRapidAPI(
  query: string,
  apiKey: string | undefined
): Promise<Product[]> {
  if (!apiKey) return [];
  const url = `https://real-time-product-search.p.rapidapi.com/search?q=${encodeURIComponent(query)}&country=us&language=en&store=target&limit=15`;
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url, {
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "real-time-product-search.p.rapidapi.com",
      },
      signal: controller.signal,
    });
    clearTimeout(t);
    if (!res.ok) return [];
    const data: RapidAPIResponse = await res.json();
    const list = data.products ?? data.data ?? data.results ?? [];
    return list
      .filter((p) => p.title || p.product_title)
      .filter((p) => isNonAlcoholicProduct(p.title ?? p.product_title ?? "", p.description ?? null))
      .map((p) => {
        const name = p.title ?? p.product_title ?? "Unknown Product";
        const price = p.price ?? p.product_price ?? null;
        const retailers: RetailerLink[] = [
          { retailerName: "Target", url: p.url ?? p.product_url ?? "", price },
        ];
        return buildProductFromOffers({
          id: `target-${p.product_id ?? Math.random().toString(36).slice(2, 9)}`,
          name,
          brand: p.brand ?? null,
          image: p.main_image ?? p.product_main_image ?? p.images?.[0] ?? undefined,
          description: p.description ?? null,
          source: "Target",
          sourceUrl: p.url ?? p.product_url ?? null,
          retailers,
          rating: p.rating ?? p.product_rating ?? null,
          reviewCount: p.reviews ?? p.product_num_reviews ?? null,
        });
      });
  } catch {
    return [];
  }
}
