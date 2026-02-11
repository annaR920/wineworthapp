import { searchGoogleCSERetailers, searchGoogleCSEGeneral } from "@/lib/googleCSESearch";
import {
  searchPricesAPI,
  searchRapidAPIPriceComparison,
  searchWineSearcher,
  searchPriceAPI,
  searchAmazonRapidAPI,
  searchTargetRapidAPI,
} from "@/lib/priceSources";

export interface RetailerLink {
  retailerName: string;
  url: string;
  price: number | null;
}

export interface Product {
  id: string;
  name: string;
  brand: string | null;
  image: string | null;
  alcoholContent: number | null;
  description: string | null;
  source: string;
  sourceUrl: string | null;
  price: number | null;
  currency: string | null;
  rating: number | null;
  reviewCount: number | null;
  inStock: boolean | null;
  wineType?: string | null; // red, white, rosé, sparkling
  qualityScore: number | null;       // 0-100, null if insufficient data
  retailers: RetailerLink[];         // empty array for external API products
  storeLocatorUrl: string | null;    // brand's "where to buy" page
  city?: string | null;              // city where product/store is located
  state?: string | null;             // state (US) or region
  countryName?: string | null;       // country name
  stores?: string[];                 // store names where product can be found
}

// Keywords that indicate non-alcoholic wine
const NA_KEYWORDS = [
  "non-alcoholic",
  "non alcoholic",
  "nonalcoholic",
  "dealcoholized",
  "de-alcoholized",
  "alcohol-free",
  "alcohol free",
  "0.0%",
  "0.0 %",
  "0%",
  "0 %",
  "zero alcohol",
  "no alcohol",
  "na wine",
  "n/a wine",
  "sans alcool",
  "alkoholfrei",
  "sin alcohol",
];

// Popular NA wine brands to search for
const NA_WINE_BRANDS = [
  "Fre",
  "Ariel",
  "Sutter Home Fre",
  "Leitz",
  "Torres Natureo",
  "Pierre Zéro",
  "Pierre Zero",
  "Oddbird",
  "Noughty",
  "Giesen",
  "Lussory",
  "Night Orient",
  "Codorníu Zero",
  "Freixenet",
  "Carl Jung",
  "Eisberg",
  "St. Regis",
  "Surely",
  "Proxies",
  "Joyus",
  "Luminara",
  "Princess",
  "Bon Voyage",
  "Thomson & Scott Noughty",
];

// Check if a product is non-alcoholic based on alcohol content or keywords
function isNonAlcoholic(
  alcoholContent: number | null | undefined,
  name: string,
  description: string | null
): boolean {
  // Check alcohol content (0 or very low, typically < 0.5%)
  if (alcoholContent !== null && alcoholContent !== undefined) {
    if (alcoholContent < 0.5) return true;
  }

  // Check keywords in name and description
  const textToCheck = `${name} ${description || ""}`.toLowerCase();
  return NA_KEYWORDS.some((keyword) => textToCheck.includes(keyword));
}

// ============================================
// Open Food Facts API (Free, no key required)
// ============================================

interface OpenFoodFactsProduct {
  code: string;
  product_name?: string;
  brands?: string;
  image_url?: string;
  alcohol_100g?: number;
  generic_name?: string;
  categories?: string;
}

interface OpenFoodFactsResponse {
  count: number;
  products: OpenFoodFactsProduct[];
}

async function searchOpenFoodFacts(query: string): Promise<Product[]> {
  // Search with the query in the wine category
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    query
  )}&search_simple=1&action=process&json=1&page_size=50&tagtype_0=categories&tag_contains_0=contains&tag_0=wines`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

    const response = await fetch(url, {
      headers: {
        "User-Agent": "WineWorth/1.0 (https://wineworth.app)",
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error("Open Food Facts API error:", response.status);
      return [];
    }

    const data: OpenFoodFactsResponse = await response.json();

    return data.products
      .filter((p) => p.product_name)
      .filter((p) =>
        isNonAlcoholic(p.alcohol_100g, p.product_name || "", p.generic_name || null)
      )
      .map((p) => ({
        id: `off-${p.code}`,
        name: p.product_name || "Unknown Product",
        brand: p.brands || null,
        image: p.image_url || null,
        alcoholContent: p.alcohol_100g ?? null,
        description: p.generic_name || null,
        source: "Open Food Facts",
        sourceUrl: `https://world.openfoodfacts.org/product/${p.code}`,
        price: null,
        currency: null,
        rating: null,
        reviewCount: null,
        inStock: null,
        qualityScore: null,
        retailers: [],
        storeLocatorUrl: getStoreLocatorUrl(p.brands || null),
      }));
  } catch (error) {
    console.error("Open Food Facts search error:", error);
    return [];
  }
}

// ============================================
// Open Food Facts - Direct category search for NA wines
// ============================================

async function searchOpenFoodFactsNAWines(): Promise<Product[]> {
  // Search directly for non-alcoholic wines category (updated URLs)
  const urls = [
    "https://world.openfoodfacts.org/facets/categories/non-alcoholic-wines.json",
    "https://world.openfoodfacts.org/facets/categories/dealcoholized-wines.json",
    "https://world.openfoodfacts.org/facets/categories/alcohol-free-wines.json",
  ];

  const allProducts: Product[] = [];

  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout per URL

      const response = await fetch(url, {
        headers: {
          "User-Agent": "WineWorth/1.0 (https://wineworth.app)",
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) continue;

      const data: OpenFoodFactsResponse = await response.json();

      const products = data.products
        .filter((p) => p.product_name)
        .map((p) => ({
          id: `off-${p.code}`,
          name: p.product_name || "Unknown Product",
          brand: p.brands || null,
          image: p.image_url || null,
          alcoholContent: p.alcohol_100g ?? null,
          description: p.generic_name || null,
          source: "Open Food Facts",
          sourceUrl: `https://world.openfoodfacts.org/product/${p.code}`,
          price: null,
          currency: null,
          rating: null,
          reviewCount: null,
          inStock: null,
          qualityScore: null,
          retailers: [],
          storeLocatorUrl: getStoreLocatorUrl(p.brands || null),
        }));

      allProducts.push(...products);
    } catch (error) {
      console.error("Open Food Facts category search error:", error);
    }
  }

  return allProducts;
}

// ============================================
// RapidAPI Walmart Search (requires API key)
// Sign up at: https://rapidapi.com
// Subscribe to: Real-Time Product Search or Walmart API
// ============================================

interface RapidAPIWalmartProduct {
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
  products?: RapidAPIWalmartProduct[];
  data?: RapidAPIWalmartProduct[];
  results?: RapidAPIWalmartProduct[];
}

async function searchWalmartRapidAPI(query: string): Promise<Product[]> {
  const apiKey = process.env.RAPIDAPI_KEY;

  if (!apiKey) {
    console.log("RAPIDAPI_KEY not set, skipping Walmart search");
    return [];
  }

  // Using Real-Time Product Search API (supports Walmart)
  const url = `https://real-time-product-search.p.rapidapi.com/search?q=${encodeURIComponent(
    query
  )}&country=us&language=en&store=walmart&limit=20`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "real-time-product-search.p.rapidapi.com",
      },
    });

    if (!response.ok) {
      console.error("RapidAPI Walmart error:", response.status);
      return [];
    }

    const data: RapidAPIResponse = await response.json();
    const products = data.products || data.data || data.results || [];

    return products
      .filter((p) => p.title || p.product_title)
      .filter((p) =>
        isNonAlcoholic(
          null,
          p.title || p.product_title || "",
          p.description || null
        )
      )
      .map((p) => {
        const rating = p.rating ?? p.product_rating ?? null;
        const reviewCount = p.reviews ?? p.product_num_reviews ?? null;
        const brand = p.brand || null;
        const price = p.price ?? p.product_price ?? null;
        return {
          id: `walmart-${p.product_id || Math.random().toString(36).substring(7)}`,
          name: p.title || p.product_title || "Unknown Product",
          brand,
          image: p.main_image || p.product_main_image || (p.images?.[0]) || null,
          alcoholContent: null,
          description: p.description || null,
          source: "Walmart",
          sourceUrl: p.url || p.product_url || null,
          price,
          currency: p.currency || "USD",
          rating,
          reviewCount,
          inStock: p.in_stock ?? (p.availability_status ? p.availability_status === "IN_STOCK" : null),
          qualityScore: computeQualityScore(rating, reviewCount, brand, price),
          retailers: [],
          storeLocatorUrl: getStoreLocatorUrl(brand),
        };
      });
  } catch (error) {
    console.error("RapidAPI Walmart search error:", error);
    return [];
  }
}

// ============================================
// General Product Search (Google Shopping via RapidAPI)
// Pulls from wine.com, Vivino, Amazon, Target, etc.
// ============================================

function detectSourceFromUrl(url: string | undefined | null): string {
  if (!url) return "Online Retailer";
  const u = url.toLowerCase();
  if (u.includes("wine.com")) return "Wine.com";
  if (u.includes("vivino.com")) return "Vivino";
  if (u.includes("amazon.com")) return "Amazon";
  if (u.includes("target.com")) return "Target";
  if (u.includes("totalwine.com")) return "Total Wine";
  if (u.includes("drizly.com")) return "Drizly";
  if (u.includes("instacart.com")) return "Instacart";
  if (u.includes("minibar")) return "Minibar";
  if (u.includes("thewhiskyexchange") || u.includes("thewhiskey")) return "Whisky Exchange";
  if (u.includes("bevmo.com")) return "BevMo";
  if (u.includes("gopuff.com")) return "Gopuff";
  if (u.includes("walmart.com")) return "Walmart";
  if (u.includes("costco.com")) return "Costco";
  if (u.includes("kroger.com")) return "Kroger";
  if (u.includes("safeway.com")) return "Safeway";
  if (u.includes("google.com")) return "Google Shopping";
  return "Online Retailer";
}

async function searchGeneralProducts(query: string): Promise<Product[]> {
  const apiKey = process.env.RAPIDAPI_KEY;

  if (!apiKey) {
    console.log("RAPIDAPI_KEY not set, skipping general product search");
    return [];
  }

  // Use Real-Time Product Search WITHOUT store filter — pulls from Google Shopping
  // which indexes wine.com, Vivino, Amazon, Total Wine, etc.
  const url = `https://real-time-product-search.p.rapidapi.com/search?q=${encodeURIComponent(
    query
  )}&country=us&language=en&limit=30`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "real-time-product-search.p.rapidapi.com",
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error("RapidAPI general search error:", response.status);
      return [];
    }

    const data: RapidAPIResponse = await response.json();
    const products = data.products || data.data || data.results || [];

    return products
      .filter((p) => p.title || p.product_title)
      .filter((p) =>
        isNonAlcoholic(
          null,
          p.title || p.product_title || "",
          p.description || null
        )
      )
      .map((p) => {
        const rating = p.rating ?? p.product_rating ?? null;
        const reviewCount = p.reviews ?? p.product_num_reviews ?? null;
        const brand = p.brand || null;
        const price = p.price ?? p.product_price ?? null;
        const productUrl = p.url || p.product_url || null;
        const source = detectSourceFromUrl(productUrl);
        return {
          id: `general-${p.product_id || Math.random().toString(36).substring(7)}`,
          name: p.title || p.product_title || "Unknown Product",
          brand,
          image: p.main_image || p.product_main_image || (p.images?.[0]) || null,
          alcoholContent: null,
          description: p.description || null,
          source,
          sourceUrl: productUrl,
          price,
          currency: p.currency || "USD",
          rating,
          reviewCount,
          inStock: p.in_stock ?? (p.availability_status ? p.availability_status === "IN_STOCK" : null),
          qualityScore: computeQualityScore(rating, reviewCount, brand, price),
          retailers: [],
          storeLocatorUrl: getStoreLocatorUrl(brand),
        };
      });
  } catch (error) {
    console.error("RapidAPI general search error:", error);
    return [];
  }
}

// ============================================
// Open Food Facts - Search by popular NA wine brands
// ============================================

async function searchOpenFoodFactsByBrands(): Promise<Product[]> {
  const allProducts: Product[] = [];

  // Search for a few popular brands (limit to avoid too many requests)
  const brandsToSearch = NA_WINE_BRANDS.slice(0, 8);

  const brandPromises = brandsToSearch.map(async (brand) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
        brand + " wine"
      )}&search_simple=1&action=process&json=1&page_size=10`;

      const response = await fetch(url, {
        headers: { "User-Agent": "WineWorth/1.0" },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) return [];

      const data: OpenFoodFactsResponse = await response.json();

      return data.products
        .filter((p) => p.product_name)
        .filter((p) =>
          isNonAlcoholic(p.alcohol_100g, p.product_name || "", p.generic_name || null)
        )
        .map((p) => {
          const productBrand = p.brands || brand;
          return {
            id: `off-${p.code}`,
            name: p.product_name || "Unknown Product",
            brand: productBrand,
            image: p.image_url || null,
            alcoholContent: p.alcohol_100g ?? null,
            description: p.generic_name || null,
            source: "Open Food Facts",
            sourceUrl: `https://world.openfoodfacts.org/product/${p.code}`,
            price: null,
            currency: null,
            rating: null,
            reviewCount: null,
            inStock: null,
            qualityScore: null,
            retailers: [],
            storeLocatorUrl: getStoreLocatorUrl(productBrand),
          };
        });
    } catch {
      return [];
    }
  });

  const results = await Promise.allSettled(brandPromises);

  for (const result of results) {
    if (result.status === "fulfilled") {
      allProducts.push(...result.value);
    }
  }

  return allProducts;
}

// Merge two products with same name: combine retailers (dedupe by retailer name), best price, prefer non-null fields
function mergeProducts(a: Product, b: Product): Product {
  const retailersMap = new Map<string, RetailerLink>();
  for (const r of [...a.retailers, ...b.retailers]) {
    const k = r.retailerName.toLowerCase();
    const existing = retailersMap.get(k);
    if (!existing || (r.price != null && (existing.price == null || r.price < existing.price))) {
      retailersMap.set(k, { ...r });
    }
  }
  const retailers = Array.from(retailersMap.values());
  const prices = retailers.map((r) => r.price).filter((x): x is number => x != null);
  const price = prices.length > 0 ? Math.min(...prices) : (a.price ?? b.price ?? null);
  const rating = a.rating ?? b.rating ?? null;
  const reviewCount = a.reviewCount ?? b.reviewCount ?? null;
  const brand = a.brand ?? b.brand ?? null;
  const qualityScore = computeQualityScore(rating, reviewCount, brand, price) ?? a.qualityScore ?? b.qualityScore ?? null;
  return {
    ...a,
    id: a.id,
    retailers,
    price,
    currency: a.currency ?? b.currency ?? null,
    brand,
    image: a.image ?? b.image ?? null,
    description: a.description ?? b.description ?? null,
    sourceUrl: a.sourceUrl ?? b.sourceUrl ?? null,
    rating,
    reviewCount,
    inStock: a.inStock ?? b.inStock ?? null,
    qualityScore,
    storeLocatorUrl: a.storeLocatorUrl ?? b.storeLocatorUrl ?? null,
    city: a.city ?? b.city ?? null,
    state: a.state ?? b.state ?? null,
    countryName: a.countryName ?? b.countryName ?? null,
    stores: a.stores?.length ? a.stores : b.stores ?? undefined,
  };
}

// ============================================
// Search for NA wine across all product sources
// ============================================

export async function searchNAWineProducts(query: string = "wine"): Promise<Product[]> {
  // Add "non-alcoholic" to query for better results
  const searchQuery = query.toLowerCase().includes("non-alcoholic")
    ? query
    : `non-alcoholic ${query}`;

  // Check if query matches a known brand
  const queryLower = query.toLowerCase();
  const isKnownBrand = NA_WINE_BRANDS.some(
    (brand) => queryLower.includes(brand.toLowerCase())
  );

  // Search curated catalog instantly (no API call needed)
  const catalogResults = searchCatalog(query);

  // Build search promises for external APIs (Open Food Facts excluded per product requirements)
  const searchPromises: Promise<Product[]>[] = [
    searchWalmartRapidAPI(searchQuery),
    searchGeneralProducts(searchQuery), // Google Shopping: wine.com, Vivino, Amazon, etc.
    searchGoogleCSERetailers(searchQuery), // Google CSE: wine.com, vivino, totalwine, etc.
    searchGoogleCSEGeneral(searchQuery),   // Google CSE: broader web (stores, supermarkets, vineyards)
    // Additional price/retailer sources (env-gated)
    searchPricesAPI(searchQuery, process.env.PRICESAPI_KEY),
    searchRapidAPIPriceComparison(searchQuery, process.env.RAPIDAPI_KEY),
    searchWineSearcher(searchQuery, process.env.WINE_SEARCHER_API_KEY, process.env.WINE_SEARCHER_BASE_URL),
    searchPriceAPI(searchQuery, process.env.PRICEAPI_TOKEN),
    searchAmazonRapidAPI(searchQuery, process.env.RAPIDAPI_KEY),
    searchTargetRapidAPI(searchQuery, process.env.RAPIDAPI_KEY),
  ];

  // Search all external sources in parallel
  const results = await Promise.allSettled(searchPromises);

  // Combine catalog results (instant) with API results
  const products: Product[] = [...catalogResults];
  for (const result of results) {
    if (result.status === "fulfilled") {
      products.push(...result.value);
    }
  }

  // Merge by product name: same name -> one product with combined retailers and best price
  const byName = new Map<string, Product>();
  for (const p of products) {
    const key = p.name.toLowerCase().trim();
    const existing = byName.get(key);
    if (!existing) {
      byName.set(key, { ...p });
      continue;
    }
    const merged = mergeProducts(existing, p);
    byName.set(key, merged);
  }
  let uniqueProducts = Array.from(byName.values());

  // Exclude Open Food Facts products from results
  uniqueProducts = uniqueProducts.filter(
    (p) =>
      p.source !== "Open Food Facts" &&
      !(p.sourceUrl?.toLowerCase().includes("openfoodfacts.org"))
  );

  // Sort: products with price & rating first, then by known brand, then by name
  uniqueProducts.sort((a, b) => {
    // Prioritize products that have both price and rating
    const aHasData = (a.price !== null ? 1 : 0) + (a.rating !== null ? 1 : 0);
    const bHasData = (b.price !== null ? 1 : 0) + (b.rating !== null ? 1 : 0);
    if (aHasData !== bHasData) return bHasData - aHasData;

    const aIsKnown = a.brand && NA_WINE_BRANDS.some(
      (brand) => a.brand!.toLowerCase().includes(brand.toLowerCase())
    );
    const bIsKnown = b.brand && NA_WINE_BRANDS.some(
      (brand) => b.brand!.toLowerCase().includes(brand.toLowerCase())
    );

    if (aIsKnown && !bIsKnown) return -1;
    if (!aIsKnown && bIsKnown) return 1;
    return a.name.localeCompare(b.name);
  });

  return uniqueProducts;
}

// ============================================
// Brand Reputation Registry
// ============================================

const PREMIUM_NA_BRANDS: Record<string, number> = {
  "leitz": 95, "oddbird": 92, "surely": 90, "proxies": 90,
  "giesen": 88, "noughty": 85, "torres natureo": 85, "luminara": 82, "joyus": 80,
  "ariel": 72, "pierre zéro": 70, "pierre zero": 70, "carl jung": 68, "eisberg": 65,
  "fre": 55, "st. regis": 45,
};

// ============================================
// Quality Scoring System
// ============================================

function computeQualityScore(
  rating: number | null,
  reviewCount: number | null,
  brand: string | null,
  price: number | null
): number | null {
  if (rating === null) return null;

  // Rating component (40%): normalize to 0-100
  const ratingScore = (rating / 5) * 100;

  // Review volume component (20%): logarithmic scale
  const reviews = reviewCount ?? 0;
  const reviewScore = reviews > 0
    ? Math.min((Math.log10(reviews) / Math.log10(5000)) * 100, 100)
    : 0;

  // Brand reputation component (20%): lookup or default 50
  const brandLower = brand?.toLowerCase() ?? "";
  const brandScore = PREMIUM_NA_BRANDS[brandLower] ?? 50;

  // Value component (20%): rating/price ratio, capped at 100
  const valueScore = price !== null && price > 0
    ? Math.min((rating / price) * 180, 100)
    : 50; // neutral if no price

  const total = ratingScore * 0.4 + reviewScore * 0.2 + brandScore * 0.2 + valueScore * 0.2;
  return Math.round(Math.max(0, Math.min(100, total)));
}

// ============================================
// Brand Store Locator Map
// ============================================

const BRAND_STORE_LOCATORS: Record<string, string> = {
  "surely": "https://www.drinksurelywines.com/pages/find-us",
  "giesen": "https://www.giesen.co.nz/stockists",
  "fre": "https://www.frewines.com/find",
  "ariel": "https://www.arielvineyards.com/find-us",
  "noughty": "https://www.thomsonandscott.com/pages/stockists",
  "oddbird": "https://www.oddbird.com/find-us",
  "leitz": "https://www.leitz-wein.de/en/retailer",
  "torres natureo": "https://www.torres.es/en/where-to-buy",
  "joyus": "https://joyuswine.com/pages/find-us",
  "proxies": "https://drinkproxies.com/pages/find-us",
  "luminara": "https://www.luminarawines.com/find",
  "carl jung": "https://www.carl-jung.de/en/where-to-buy",
  "st. regis": "https://www.stregis-wines.com/find-us",
  "pierre zéro": "https://www.pierre-zero.com/find-us",
  "pierre zero": "https://www.pierre-zero.com/find-us",
  "eisberg": "https://www.eisberg.co.uk/where-to-buy",
};

function getStoreLocatorUrl(brand: string | null): string | null {
  if (!brand) return null;
  return BRAND_STORE_LOCATORS[brand.toLowerCase()] ?? null;
}

// ============================================
// Curated NA Wine Catalog
// Direct-to-consumer brands with known product info
// ============================================

interface CatalogWine {
  id: string;
  name: string;
  brand: string;
  description: string;
  image: string | null;
  price: number | null;
  rating: number | null;
  reviewCount: number | null;
  sourceUrl: string;
  type: string; // red, white, rosé, sparkling
  retailers: RetailerLink[];
}

const NA_WINE_CATALOG: CatalogWine[] = [
  // Surely Wines
  {
    id: "catalog-surely-sauv-blanc",
    name: "Surely Non-Alcoholic Sauvignon Blanc",
    brand: "Surely",
    description: "Crisp and refreshing with notes of citrus, green apple, and tropical fruit. Less than 0.5% ABV.",
    image: null,
    price: 24.99,
    rating: 4.3,
    reviewCount: 850,
    sourceUrl: "https://www.drinksurelywines.com",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.drinksurelywines.com", price: 24.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Surely+Non-Alcoholic+Sauvignon+Blanc", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=surely+non+alcoholic+sauvignon+blanc", price: null },
    ],
  },
  {
    id: "catalog-surely-sparkling-rose",
    name: "Surely Non-Alcoholic Sparkling Rosé",
    brand: "Surely",
    description: "Light and bubbly with strawberry and watermelon notes. Made from real wine, dealcoholized.",
    image: null,
    price: 24.99,
    rating: 4.5,
    reviewCount: 1200,
    sourceUrl: "https://www.drinksurelywines.com",
    type: "sparkling",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.drinksurelywines.com", price: 24.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Surely+Non-Alcoholic+Sparkling+Rose", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=surely+non+alcoholic+sparkling+rose", price: null },
    ],
  },
  {
    id: "catalog-surely-pinot-noir",
    name: "Surely Non-Alcoholic Pinot Noir",
    brand: "Surely",
    description: "Medium-bodied with cherry, raspberry, and earthy undertones. Dealcoholized from real Pinot Noir.",
    image: null,
    price: 24.99,
    rating: 4.2,
    reviewCount: 600,
    sourceUrl: "https://www.drinksurelywines.com",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.drinksurelywines.com", price: 24.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Surely+Non-Alcoholic+Pinot+Noir", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=surely+non+alcoholic+pinot+noir", price: null },
    ],
  },
  // Giesen
  {
    id: "catalog-giesen-sauv-blanc",
    name: "Giesen 0% Sauvignon Blanc",
    brand: "Giesen",
    description: "Award-winning New Zealand Sauvignon Blanc, dealcoholized. Passionfruit, lime, and herbaceous notes.",
    image: null,
    price: 12.99,
    rating: 4.4,
    reviewCount: 2100,
    sourceUrl: "https://www.giesen.co.nz/giesen-0-percent",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.giesen.co.nz/giesen-0-percent", price: 12.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=giesen+0%25+sauvignon+blanc", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=giesen+0+sauvignon+blanc", price: null },
    ],
  },
  {
    id: "catalog-giesen-pinot-grigio",
    name: "Giesen 0% Pinot Grigio",
    brand: "Giesen",
    description: "Light and crisp with pear, apple, and subtle floral aromas. Zero alcohol.",
    image: null,
    price: 12.99,
    rating: 4.2,
    reviewCount: 800,
    sourceUrl: "https://www.giesen.co.nz/giesen-0-percent",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.giesen.co.nz/giesen-0-percent", price: 12.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=giesen+0%25+pinot+grigio", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=giesen+0+pinot+grigio", price: null },
    ],
  },
  {
    id: "catalog-giesen-merlot",
    name: "Giesen 0% Merlot",
    brand: "Giesen",
    description: "Plum and dark cherry flavors with a smooth finish. Dealcoholized from premium Merlot grapes.",
    image: null,
    price: 12.99,
    rating: 4.0,
    reviewCount: 650,
    sourceUrl: "https://www.giesen.co.nz/giesen-0-percent",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.giesen.co.nz/giesen-0-percent", price: 12.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=giesen+0%25+merlot", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=giesen+0+merlot", price: null },
    ],
  },
  // Fre Wines (Sutter Home)
  {
    id: "catalog-fre-chardonnay",
    name: "Fre Chardonnay Non-Alcoholic Wine",
    brand: "Fre",
    description: "Aromas of apple, pear, and a hint of vanilla. Made through spinning cone technology.",
    image: null,
    price: 6.99,
    rating: 3.8,
    reviewCount: 3500,
    sourceUrl: "https://www.frewines.com",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.frewines.com", price: 6.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Fre+Non-Alcoholic+Chardonnay", price: null },
      { retailerName: "Walmart", url: "https://www.walmart.com/search?q=Fre+Non-Alcoholic+Chardonnay", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=fre+non+alcoholic+chardonnay", price: null },
    ],
  },
  {
    id: "catalog-fre-red-blend",
    name: "Fre Red Blend Non-Alcoholic Wine",
    brand: "Fre",
    description: "Rich berry flavors with hints of chocolate and vanilla. Alcohol removed after fermentation.",
    image: null,
    price: 6.99,
    rating: 3.7,
    reviewCount: 2800,
    sourceUrl: "https://www.frewines.com",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.frewines.com", price: 6.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Fre+Non-Alcoholic+Red+Blend", price: null },
      { retailerName: "Walmart", url: "https://www.walmart.com/search?q=Fre+Non-Alcoholic+Red+Blend", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=fre+non+alcoholic+red+blend", price: null },
    ],
  },
  {
    id: "catalog-fre-sparkling-brut",
    name: "Fre Sparkling Brut Non-Alcoholic",
    brand: "Fre",
    description: "Bright and effervescent with crisp apple and citrus notes. Perfect for celebrations.",
    image: null,
    price: 6.99,
    rating: 4.0,
    reviewCount: 1900,
    sourceUrl: "https://www.frewines.com",
    type: "sparkling",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.frewines.com", price: 6.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Fre+Non-Alcoholic+Sparkling+Brut", price: null },
      { retailerName: "Walmart", url: "https://www.walmart.com/search?q=Fre+Non-Alcoholic+Sparkling+Brut", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=fre+non+alcoholic+sparkling+brut", price: null },
    ],
  },
  {
    id: "catalog-fre-moscato",
    name: "Fre Moscato Non-Alcoholic Wine",
    brand: "Fre",
    description: "Sweet and fruity with peach and apricot flavors. Light and refreshing.",
    image: null,
    price: 6.99,
    rating: 4.1,
    reviewCount: 2200,
    sourceUrl: "https://www.frewines.com",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.frewines.com", price: 6.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Fre+Non-Alcoholic+Moscato", price: null },
      { retailerName: "Walmart", url: "https://www.walmart.com/search?q=Fre+Non-Alcoholic+Moscato", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=fre+non+alcoholic+moscato", price: null },
    ],
  },
  // Ariel
  {
    id: "catalog-ariel-cabernet",
    name: "Ariel Cabernet Sauvignon Non-Alcoholic",
    brand: "Ariel",
    description: "Bold blackcurrant and cherry flavors. Pioneer in dealcoholized wines since 1985.",
    image: null,
    price: 9.99,
    rating: 4.0,
    reviewCount: 1500,
    sourceUrl: "https://www.arielvineyards.com",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.arielvineyards.com", price: 9.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Ariel+Non-Alcoholic+Cabernet+Sauvignon", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=ariel+non+alcoholic+cabernet", price: null },
    ],
  },
  {
    id: "catalog-ariel-chardonnay",
    name: "Ariel Chardonnay Non-Alcoholic",
    brand: "Ariel",
    description: "Tropical fruit and vanilla notes with a creamy texture. Award-winning NA wine.",
    image: null,
    price: 9.99,
    rating: 4.1,
    reviewCount: 1200,
    sourceUrl: "https://www.arielvineyards.com",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.arielvineyards.com", price: 9.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Ariel+Non-Alcoholic+Chardonnay", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=ariel+non+alcoholic+chardonnay", price: null },
    ],
  },
  // Noughty (Thomson & Scott)
  {
    id: "catalog-noughty-sparkling-chardonnay",
    name: "Noughty Alcohol-Free Sparkling Chardonnay",
    brand: "Noughty",
    description: "Organic, vegan sparkling wine with apple, pear, and white peach notes. Only 14 calories per glass.",
    image: null,
    price: 14.99,
    rating: 4.3,
    reviewCount: 950,
    sourceUrl: "https://www.thomsonandscott.com/collections/noughty",
    type: "sparkling",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.thomsonandscott.com/collections/noughty", price: 14.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Noughty+Alcohol-Free+Sparkling+Chardonnay", price: null },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=noughty+sparkling+chardonnay", price: null },
    ],
  },
  {
    id: "catalog-noughty-rouge",
    name: "Noughty Alcohol-Free Rouge",
    brand: "Noughty",
    description: "Dealcoholized red wine with dark fruit and spice. Organic and vegan.",
    image: null,
    price: 14.99,
    rating: 4.1,
    reviewCount: 520,
    sourceUrl: "https://www.thomsonandscott.com/collections/noughty",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.thomsonandscott.com/collections/noughty", price: 14.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Noughty+Alcohol-Free+Rouge", price: null },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=noughty+rouge", price: null },
    ],
  },
  // Oddbird
  {
    id: "catalog-oddbird-sparkling-rose",
    name: "Oddbird Sparkling Rosé Non-Alcoholic",
    brand: "Oddbird",
    description: "French sparkling rosé, dealcoholized. Strawberry and citrus aromas with fine bubbles.",
    image: null,
    price: 18.99,
    rating: 4.4,
    reviewCount: 700,
    sourceUrl: "https://www.oddbird.com",
    type: "sparkling",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.oddbird.com", price: 18.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=oddbird+sparkling+rose", price: null },
      { retailerName: "Drizly", url: "https://drizly.com/search?q=oddbird+sparkling+rose", price: null },
    ],
  },
  // Leitz
  {
    id: "catalog-leitz-eins-zwei-zero-riesling",
    name: "Leitz Eins Zwei Zero Riesling",
    brand: "Leitz",
    description: "German Riesling, dealcoholized. Green apple, peach, and mineral notes. From premium Rheingau estate.",
    image: null,
    price: 14.99,
    rating: 4.5,
    reviewCount: 1800,
    sourceUrl: "https://www.leitz-wein.de/en/wines/eins-zwei-zero",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.leitz-wein.de/en/wines/eins-zwei-zero", price: 14.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=leitz+eins+zwei+zero+riesling", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=leitz+eins+zwei+zero+riesling", price: null },
    ],
  },
  {
    id: "catalog-leitz-eins-zwei-zero-sparkling",
    name: "Leitz Eins Zwei Zero Sparkling Riesling",
    brand: "Leitz",
    description: "Sparkling Riesling from Germany. Elegant bubbles with citrus and floral notes.",
    image: null,
    price: 16.99,
    rating: 4.6,
    reviewCount: 1400,
    sourceUrl: "https://www.leitz-wein.de/en/wines/eins-zwei-zero",
    type: "sparkling",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.leitz-wein.de/en/wines/eins-zwei-zero", price: 16.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=leitz+eins+zwei+zero+sparkling", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=leitz+eins+zwei+zero+sparkling", price: null },
    ],
  },
  // Torres Natureo
  {
    id: "catalog-torres-natureo-muscat",
    name: "Torres Natureo Muscat Non-Alcoholic",
    brand: "Torres Natureo",
    description: "Spanish Muscat, dealcoholized. Floral and tropical fruit aromas. From the renowned Torres family.",
    image: null,
    price: 10.99,
    rating: 4.2,
    reviewCount: 900,
    sourceUrl: "https://www.torres.es/en/wines/natureo",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.torres.es/en/wines/natureo", price: 10.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=torres+natureo+muscat", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=torres+natureo+muscat", price: null },
    ],
  },
  {
    id: "catalog-torres-natureo-syrah",
    name: "Torres Natureo Syrah Non-Alcoholic",
    brand: "Torres Natureo",
    description: "Dealcoholized Syrah/Cabernet with berry and spice. Full-bodied NA red wine.",
    image: null,
    price: 10.99,
    rating: 4.0,
    reviewCount: 750,
    sourceUrl: "https://www.torres.es/en/wines/natureo",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.torres.es/en/wines/natureo", price: 10.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=torres+natureo+syrah", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=torres+natureo+syrah", price: null },
    ],
  },
  // Joyus
  {
    id: "catalog-joyus-sparkling-white",
    name: "Joyus Non-Alcoholic Sparkling White",
    brand: "Joyus",
    description: "Light, refreshing sparkling white with citrus and green apple. Fewer calories than juice.",
    image: null,
    price: 19.99,
    rating: 4.3,
    reviewCount: 400,
    sourceUrl: "https://joyuswine.com",
    type: "sparkling",
    retailers: [
      { retailerName: "Brand Direct", url: "https://joyuswine.com", price: 19.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Joyus+Non-Alcoholic+Sparkling+White", price: null },
    ],
  },
  // Proxies
  {
    id: "catalog-proxies-red-ember",
    name: "Proxies Red Ember",
    brand: "Proxies",
    description: "Complex NA wine alternative with tart cherry, hibiscus, and spice. Crafted for food pairing.",
    image: null,
    price: 25.00,
    rating: 4.4,
    reviewCount: 350,
    sourceUrl: "https://drinkproxies.com",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://drinkproxies.com", price: 25.00 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Proxies+Red+Ember", price: null },
    ],
  },
  // Luminara
  {
    id: "catalog-luminara-chardonnay",
    name: "Luminara Non-Alcoholic Chardonnay",
    brand: "Luminara",
    description: "By the makers of Meiomi. Rich chardonnay with butter, vanilla, and citrus notes.",
    image: null,
    price: 14.99,
    rating: 4.2,
    reviewCount: 550,
    sourceUrl: "https://www.luminarawines.com",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.luminarawines.com", price: 14.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=luminara+chardonnay", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=luminara+non+alcoholic+chardonnay", price: null },
    ],
  },
  {
    id: "catalog-luminara-cabernet",
    name: "Luminara Non-Alcoholic Cabernet Sauvignon",
    brand: "Luminara",
    description: "Bold NA red from premium California grapes. Dark cherry, plum, and mocha.",
    image: null,
    price: 14.99,
    rating: 4.1,
    reviewCount: 480,
    sourceUrl: "https://www.luminarawines.com",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.luminarawines.com", price: 14.99 },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=luminara+cabernet+sauvignon", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=luminara+non+alcoholic+cabernet", price: null },
    ],
  },
  // Carl Jung
  {
    id: "catalog-carl-jung-riesling",
    name: "Carl Jung De-Alcoholized Riesling",
    brand: "Carl Jung",
    description: "German Riesling pioneer in dealcoholization. Crisp and fruity with mineral undertones.",
    image: null,
    price: 8.99,
    rating: 3.9,
    reviewCount: 700,
    sourceUrl: "https://www.carl-jung.de/en",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.carl-jung.de/en", price: 8.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Carl+Jung+De-Alcoholized+Riesling", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=carl+jung+riesling", price: null },
    ],
  },
  {
    id: "catalog-carl-jung-merlot",
    name: "Carl Jung De-Alcoholized Merlot",
    brand: "Carl Jung",
    description: "Smooth NA Merlot with plum, dark berry, and subtle oak. From Germany's NA wine pioneer.",
    image: null,
    price: 8.99,
    rating: 3.8,
    reviewCount: 550,
    sourceUrl: "https://www.carl-jung.de/en",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.carl-jung.de/en", price: 8.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Carl+Jung+De-Alcoholized+Merlot", price: null },
      { retailerName: "Total Wine", url: "https://www.totalwine.com/search/all?text=carl+jung+merlot", price: null },
    ],
  },
  // St. Regis
  {
    id: "catalog-st-regis-cabernet",
    name: "St. Regis Non-Alcoholic Cabernet Sauvignon",
    brand: "St. Regis",
    description: "Full-bodied NA red wine with dark fruit and oak. Made from premium varietal grapes.",
    image: null,
    price: 7.99,
    rating: 3.6,
    reviewCount: 400,
    sourceUrl: "https://www.stregis-wines.com",
    type: "red",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.stregis-wines.com", price: 7.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=St.+Regis+Non-Alcoholic+Cabernet+Sauvignon", price: null },
      { retailerName: "Walmart", url: "https://www.walmart.com/search?q=St.+Regis+Non-Alcoholic+Cabernet", price: null },
    ],
  },
  {
    id: "catalog-st-regis-chardonnay",
    name: "St. Regis Non-Alcoholic Chardonnay",
    brand: "St. Regis",
    description: "Fresh and fruity white wine with apple and citrus. Dealcoholized from real Chardonnay.",
    image: null,
    price: 7.99,
    rating: 3.7,
    reviewCount: 350,
    sourceUrl: "https://www.stregis-wines.com",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.stregis-wines.com", price: 7.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=St.+Regis+Non-Alcoholic+Chardonnay", price: null },
      { retailerName: "Walmart", url: "https://www.walmart.com/search?q=St.+Regis+Non-Alcoholic+Chardonnay", price: null },
    ],
  },
  // Pierre Zéro
  {
    id: "catalog-pierre-zero-sparkling-blanc",
    name: "Pierre Zéro Sparkling Blanc de Blancs",
    brand: "Pierre Zéro",
    description: "French sparkling wine, alcohol-free. Fine bubbles with green apple and white flower notes.",
    image: null,
    price: 11.99,
    rating: 4.1,
    reviewCount: 600,
    sourceUrl: "https://www.pierre-zero.com",
    type: "sparkling",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.pierre-zero.com", price: 11.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Pierre+Zero+Sparkling+Blanc+de+Blancs", price: null },
      { retailerName: "Wine.com", url: "https://www.wine.com/search?searchText=pierre+zero+sparkling", price: null },
    ],
  },
  // Eisberg
  {
    id: "catalog-eisberg-sauvignon-blanc",
    name: "Eisberg Alcohol-Free Sauvignon Blanc",
    brand: "Eisberg",
    description: "UK's best-selling alcohol-free wine. Zesty citrus and tropical fruit flavors.",
    image: null,
    price: 5.99,
    rating: 3.9,
    reviewCount: 1100,
    sourceUrl: "https://www.eisberg.co.uk",
    type: "white",
    retailers: [
      { retailerName: "Brand Direct", url: "https://www.eisberg.co.uk", price: 5.99 },
      { retailerName: "Amazon", url: "https://www.amazon.com/s?k=Eisberg+Alcohol-Free+Sauvignon+Blanc", price: null },
    ],
  },
];

function searchCatalog(query: string): Product[] {
  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\s+/).filter((w) => w.length > 1);

  return NA_WINE_CATALOG
    .filter((wine) => {
      const searchText = `${wine.name} ${wine.brand} ${wine.description} ${wine.type}`.toLowerCase();
      // Match if any query word appears in the wine data
      return queryWords.some((word) => searchText.includes(word));
    })
    .map((wine) => ({
      id: wine.id,
      name: wine.name,
      brand: wine.brand,
      image: wine.image,
      alcoholContent: 0,
      description: wine.description,
      source: "WineWorth Catalog",
      sourceUrl: wine.sourceUrl,
      price: wine.price,
      currency: "USD",
      rating: wine.rating,
      reviewCount: wine.reviewCount,
      inStock: true,
      wineType: wine.type,
      qualityScore: computeQualityScore(wine.rating, wine.reviewCount, wine.brand, wine.price),
      retailers: wine.retailers,
      storeLocatorUrl: getStoreLocatorUrl(wine.brand),
    }));
}
