import { Product, RetailerLink } from "@/lib/products";

// ============================================
// Google Custom Search JSON API Integration
// Searches wine retailer sites + general web for NA wines
// ============================================

// --- Google CSE Response Types ---

interface GoogleCSEResponse {
  items?: GoogleCSEItem[];
}

interface GoogleCSEItem {
  title: string;
  link: string;
  displayLink: string;
  snippet: string;
  cacheId?: string;
  pagemap?: {
    cse_thumbnail?: Array<{ src: string; width: string; height: string }>;
    cse_image?: Array<{ src: string }>;
    metatags?: Array<Record<string, string>>;
    product?: Array<Record<string, string>>;
    offer?: Array<Record<string, string>>;
    aggregaterating?: Array<Record<string, string>>;
    postaladdress?: Array<Record<string, string>>;
    localbusiness?: Array<Record<string, string>>;
    organization?: Array<Record<string, string>>;
  };
}

// --- Page Metadata (from scraping product pages) ---

interface PageMetadata {
  name: string | null;
  description: string | null;
  image: string | null;
  price: number | null;
  currency: string | null;
  rating: number | null;
  reviewCount: number | null;
  inStock: boolean | null;
  brand: string | null;
  city: string | null;
  state: string | null;
  countryName: string | null;
}

// --- Constants ---

// Local copy — NA_KEYWORDS is not exported from products.ts
const CSE_NA_KEYWORDS = [
  "non-alcoholic", "non alcoholic", "nonalcoholic",
  "dealcoholized", "de-alcoholized", "alcohol-free", "alcohol free",
  "0.0%", "0.0 %", "0%", "0 %",
  "zero alcohol", "no alcohol",
  "na wine", "n/a wine",
  "sans alcool", "alkoholfrei", "sin alcohol",
  "alcohol removed", "alcohol-removed",
];

const RETAILER_MAP: Record<string, string> = {
  "wine.com": "Wine.com",
  "vivino.com": "Vivino",
  "wine-searcher.com": "Wine-Searcher",
  "nakedwines.com": "Naked Wines",
  "wines.com": "Wines.com",
  "totalwine.com": "Total Wine",
  "klwines.com": "K&L Wines",
  "cellartracker.com": "CellarTracker",
  "decanter.com": "Decanter",
  "walmart.com": "Walmart",
  "target.com": "Target",
  "amazon.com": "Amazon",
  "kroger.com": "Kroger",
  "costco.com": "Costco",
  "traderjoes.com": "Trader Joe's",
  "wholefoodsmarket.com": "Whole Foods",
  "instacart.com": "Instacart",
  "drizly.com": "Drizly",
  "bevmo.com": "BevMo",
  "safeway.com": "Safeway",
};

// Store type keywords to detect from snippets
const STORE_TYPE_KEYWORDS = [
  "supermarket", "warehouse", "grocery", "store", "vineyard", "winery",
  "market", "cellar", "shop", "retailer", "liquor",
];

const KNOWN_BRANDS = [
  "Fre", "Ariel", "Sutter Home Fre", "Leitz", "Torres Natureo",
  "Pierre Zéro", "Pierre Zero", "Oddbird", "Noughty", "Giesen",
  "Lussory", "Night Orient", "Codorníu", "Freixenet", "Carl Jung",
  "Eisberg", "St. Regis", "Surely", "Proxies", "Joyus", "Luminara",
  "Thomson & Scott", "Bon Voyage", "Princess",
];

// US state abbreviations for location parsing
const US_STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
  MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire",
  NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina",
  ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee",
  TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
  WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", DC: "District of Columbia",
};

// --- Helper Functions ---

function isNonAlcoholicCSE(title: string, snippet: string): boolean {
  const text = `${title} ${snippet}`.toLowerCase();
  return CSE_NA_KEYWORDS.some((kw) => text.includes(kw));
}

function detectRetailerFromLink(link: string): string {
  try {
    const hostname = new URL(link).hostname.replace("www.", "");
    for (const [domain, name] of Object.entries(RETAILER_MAP)) {
      if (hostname.includes(domain)) return name;
    }
  } catch {
    // invalid URL
  }
  return "Online Retailer";
}

function detectWineTypeFromText(text: string): string | null {
  const t = text.toLowerCase();
  if (/\brosé\b|\brose\b/.test(t)) return "rosé";
  if (/\bsparkling\b|\bbrut\b|\bcava\b|\bprosecco\b|\bchampagne\b/.test(t)) return "sparkling";
  if (/\bcabernet\b|\bmerlot\b|\bpinot noir\b|\bsyrah\b|\bred blend\b|\bred wine\b|\bshiraz\b|\bmalbec\b|\btempranillo\b/.test(t)) return "red";
  if (/\bchardonnay\b|\bsauvignon blanc\b|\briesling\b|\bpinot grigio\b|\bmoscato\b|\bwhite wine\b|\bwhite blend\b/.test(t)) return "white";
  return null;
}

function extractBrandFromTitle(title: string): string | null {
  const titleLower = title.toLowerCase();
  for (const brand of KNOWN_BRANDS) {
    if (titleLower.includes(brand.toLowerCase())) return brand;
  }
  return null;
}

function parsePriceFromText(text: string): number | null {
  const dollarMatch = text.match(/\$(\d+(?:\.\d{1,2})?)/);
  if (dollarMatch) return parseFloat(dollarMatch[1]);
  const euroMatch = text.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:€|EUR)/);
  if (euroMatch) return parseFloat(euroMatch[1].replace(",", "."));
  return null;
}

// Extract location (city, state, country) from CSE pagemap and snippet
function extractLocation(item: GoogleCSEItem): { city: string | null; state: string | null; countryName: string | null } {
  let city: string | null = null;
  let state: string | null = null;
  let countryName: string | null = null;

  // 1. Try postaladdress from pagemap
  const address = item.pagemap?.postaladdress?.[0];
  if (address) {
    city = address["addresslocality"] || address["addressLocality"] || null;
    state = address["addressregion"] || address["addressRegion"] || null;
    countryName = address["addresscountry"] || address["addressCountry"] || null;
  }

  // 2. Try localbusiness from pagemap
  if (!city) {
    const business = item.pagemap?.localbusiness?.[0];
    if (business) {
      city = business["addresslocality"] || business["addressLocality"] || null;
      state = business["addressregion"] || business["addressRegion"] || null;
      countryName = business["addresscountry"] || business["addressCountry"] || null;
    }
  }

  // 3. Try metatags for geo data
  if (!city) {
    const metatags = item.pagemap?.metatags?.[0] || {};
    city = metatags["geo.placename"] || metatags["geo:placename"] || null;
    state = state || metatags["geo.region"] || metatags["geo:region"] || null;
    countryName = countryName || metatags["og:country-name"] || null;
  }

  // 4. Try to parse "City, ST" or "City, State" from snippet
  if (!city) {
    const snippet = item.snippet || "";
    // Match "City, XX" where XX is a US state abbreviation
    const cityStateMatch = snippet.match(/(?:in|from|at|near)\s+([A-Z][a-zA-Z\s]+),\s*([A-Z]{2})\b/);
    if (cityStateMatch && US_STATES[cityStateMatch[2]]) {
      city = cityStateMatch[1].trim();
      state = cityStateMatch[2];
      countryName = countryName || "United States";
    }
  }

  // Normalize country
  if (countryName) {
    const c = countryName.toLowerCase();
    if (c === "us" || c === "usa" || c === "united states of america") countryName = "United States";
    if (c === "uk" || c === "gb" || c === "united kingdom") countryName = "United Kingdom";
  }

  return { city, state, countryName };
}

// Extract store names from snippet and pagemap
function extractStores(item: GoogleCSEItem): string[] {
  const stores: string[] = [];
  const retailer = detectRetailerFromLink(item.link);
  if (retailer !== "Online Retailer") stores.push(retailer);

  // Check snippet for store mentions
  const snippet = (item.snippet || "").toLowerCase();
  const storePatterns = [
    /(?:available at|sold at|buy at|find at|shop at)\s+([A-Z][a-zA-Z\s&']+)/gi,
    /(?:walmart|target|costco|kroger|whole foods|trader joe'?s|safeway|total wine|bevmo)/gi,
  ];

  for (const pattern of storePatterns) {
    let match;
    const source = item.snippet || "";
    while ((match = pattern.exec(source)) !== null) {
      const storeName = match[1] ? match[1].trim() : match[0].trim();
      const normalized = storeName.charAt(0).toUpperCase() + storeName.slice(1);
      if (normalized.length > 2 && !stores.includes(normalized)) {
        stores.push(normalized);
      }
    }
  }

  // Check pagemap organization
  const org = item.pagemap?.organization?.[0];
  if (org?.name && !stores.includes(org.name)) {
    stores.push(org.name);
  }

  return stores;
}

// Local quality score computation (mirrors products.ts logic, default brand score of 50)
function computeQualityScoreLocal(
  rating: number | null,
  reviewCount: number | null,
  price: number | null
): number | null {
  if (rating === null) return null;

  const ratingScore = (rating / 5) * 100;
  const reviews = reviewCount ?? 0;
  const reviewScore = reviews > 0
    ? Math.min((Math.log10(reviews) / Math.log10(5000)) * 100, 100)
    : 0;
  const brandScore = 50;
  const valueScore = price !== null && price > 0
    ? Math.min((rating / price) * 180, 100)
    : 50;

  const total = ratingScore * 0.4 + reviewScore * 0.2 + brandScore * 0.2 + valueScore * 0.2;
  return Math.round(Math.max(0, Math.min(100, total)));
}

// --- Product Page Metadata Fetcher ---

async function fetchProductPageMetadata(url: string): Promise<PageMetadata> {
  const result: PageMetadata = {
    name: null, description: null, image: null,
    price: null, currency: null, rating: null,
    reviewCount: null, inStock: null, brand: null,
    city: null, state: null, countryName: null,
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(url, {
      headers: { "User-Agent": "WineWorth/1.0 (https://wineworth.app)" },
      signal: controller.signal,
      redirect: "follow",
    });

    clearTimeout(timeoutId);
    if (!response.ok) return result;

    const html = await response.text();

    // 1. Try JSON-LD structured data
    const jsonLdMatches = html.match(
      /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    );
    if (jsonLdMatches) {
      for (const match of jsonLdMatches) {
        try {
          const content = match.replace(/<script[^>]*>/, "").replace(/<\/script>/, "");
          const data = JSON.parse(content);
          const items = Array.isArray(data)
            ? data
            : data["@graph"]
              ? data["@graph"]
              : [data];

          for (const item of items) {
            const itemType = item["@type"];
            const isProduct =
              itemType === "Product" ||
              (Array.isArray(itemType) && itemType.includes("Product"));
            if (!isProduct) continue;

            result.name = result.name || item.name || null;
            result.description = result.description || item.description || null;
            result.image = result.image || (typeof item.image === "string" ? item.image : item.image?.url) || null;
            result.brand = result.brand || item.brand?.name || (typeof item.brand === "string" ? item.brand : null);

            const offers = item.offers || item.offer;
            if (offers) {
              const offer = Array.isArray(offers) ? offers[0] : offers;
              if (offer.price != null && result.price === null) result.price = parseFloat(String(offer.price));
              // Some retailers use lowPrice / highPrice instead of price
              if (result.price === null && offer.lowPrice != null) result.price = parseFloat(String(offer.lowPrice));
              if (result.price === null && offer.highPrice != null) result.price = parseFloat(String(offer.highPrice));
              result.currency = result.currency || offer.priceCurrency || null;
              if (offer.availability) {
                result.inStock = offer.availability.toLowerCase().includes("instock");
              }
              // Extract seller location
              if (offer.seller?.address) {
                const addr = offer.seller.address;
                result.city = result.city || addr.addressLocality || null;
                result.state = result.state || addr.addressRegion || null;
                result.countryName = result.countryName || addr.addressCountry || null;
              }
            }

            const aggRating = item.aggregateRating;
            if (aggRating) {
              if (aggRating.ratingValue && result.rating === null) result.rating = parseFloat(aggRating.ratingValue);
              if (aggRating.reviewCount && result.reviewCount === null) result.reviewCount = parseInt(aggRating.reviewCount, 10);
              if (result.reviewCount === null && aggRating.ratingCount) result.reviewCount = parseInt(aggRating.ratingCount, 10);
            }
          }
        } catch {
          // ignore JSON parse errors
        }
      }
    }

    // 2. Fill gaps with OpenGraph / meta tags
    const ogTags: Record<string, string> = {};
    const metaRegex = /<meta\s+(?:property|name)\s*=\s*["']([^"']+)["']\s+content\s*=\s*["']([^"']*?)["']\s*\/?>/gi;
    let metaMatch;
    while ((metaMatch = metaRegex.exec(html)) !== null) {
      ogTags[metaMatch[1].toLowerCase()] = metaMatch[2];
    }
    const metaRegex2 = /<meta\s+content\s*=\s*["']([^"']*?)["']\s+(?:property|name)\s*=\s*["']([^"']+)["']\s*\/?>/gi;
    while ((metaMatch = metaRegex2.exec(html)) !== null) {
      ogTags[metaMatch[2].toLowerCase()] = metaMatch[1];
    }

    result.name = result.name || ogTags["og:title"] || null;
    result.description = result.description || ogTags["og:description"] || ogTags["description"] || null;
    result.image = result.image || ogTags["og:image"] || null;
    if (result.price === null) {
      const ogPrice = ogTags["og:price:amount"] || ogTags["product:price:amount"];
      if (ogPrice) result.price = parseFloat(ogPrice);
    }
    result.currency = result.currency || ogTags["og:price:currency"] || ogTags["product:price:currency"] || null;
    result.city = result.city || ogTags["geo.placename"] || ogTags["geo:placename"] || null;
    result.state = result.state || ogTags["geo.region"] || ogTags["geo:region"] || null;
    result.countryName = result.countryName || ogTags["og:country-name"] || null;
  } catch {
    // Silently fail — page fetch is optional enrichment
  }

  return result;
}

// --- Core CSE Search (shared logic) ---

function buildProductsFromCSEItems(items: GoogleCSEItem[], idPrefix: string): {
  link: string;
  cacheId: string | undefined;
  needsEnrichment: boolean;
  product: Product;
}[] {
  return items.map((item) => {
    const retailer = detectRetailerFromLink(item.link);
    const metatags = item.pagemap?.metatags?.[0] || {};
    const productData = item.pagemap?.product?.[0] || {};
    const offerData = item.pagemap?.offer?.[0] || {};
    const ratingData = item.pagemap?.aggregaterating?.[0] || {};
    const cseImage = item.pagemap?.cse_image?.[0]?.src || null;
    const thumbnail = item.pagemap?.cse_thumbnail?.[0]?.src || null;

    const image = cseImage || thumbnail || metatags["og:image"] || null;
    const brand = extractBrandFromTitle(item.title) || productData["brand"] || null;

    let price: number | null = null;
    if (offerData["price"]) price = parseFloat(offerData["price"]);
    if (price === null && metatags["og:price:amount"]) price = parseFloat(metatags["og:price:amount"]);
    if (price === null && metatags["product:price:amount"]) price = parseFloat(metatags["product:price:amount"]);
    if (price === null) price = parsePriceFromText(item.snippet);

    let currency = offerData["pricecurrency"] || metatags["og:price:currency"] || metatags["product:price:currency"] || null;
    if (price !== null && !currency) currency = "USD";

    let rating: number | null = null;
    if (ratingData["ratingvalue"]) rating = parseFloat(ratingData["ratingvalue"]);
    let reviewCount: number | null = null;
    if (ratingData["reviewcount"]) reviewCount = parseInt(ratingData["reviewcount"], 10);
    if (reviewCount === null && ratingData["ratingcount"]) reviewCount = parseInt(ratingData["ratingcount"], 10);

    let inStock: boolean | null = null;
    if (offerData["availability"]) {
      inStock = offerData["availability"].toLowerCase().includes("instock");
    }

    const wineType = detectWineTypeFromText(item.title + " " + item.snippet);
    const description = item.snippet || metatags["og:description"] || null;
    const location = extractLocation(item);
    const stores = extractStores(item);

    const needsEnrichment = price === null || rating === null || image === null;

    return {
      link: item.link,
      cacheId: item.cacheId,
      needsEnrichment,
      product: {
        id: `${idPrefix}-${item.cacheId || Math.random().toString(36).substring(2, 9)}`,
        name: item.title,
        brand,
        image,
        alcoholContent: null,
        description,
        source: retailer,
        sourceUrl: item.link,
        price,
        currency,
        rating,
        reviewCount,
        inStock,
        wineType,
        qualityScore: null,
        retailers: [] as RetailerLink[],
        storeLocatorUrl: null,
        city: location.city,
        state: location.state,
        countryName: location.countryName,
        stores,
      },
    };
  });
}

async function enrichAndFinalize(partialProducts: ReturnType<typeof buildProductsFromCSEItems>): Promise<Product[]> {
  // Enrich products missing data (limit to 10 page fetches). Prefer in-stock items missing price.
  const needsEnrichment = partialProducts.filter((pp) => pp.needsEnrichment);
  const withStockNoPrice = needsEnrichment.filter(
    (pp) => pp.product.inStock === true && pp.product.price === null
  );
  const rest = needsEnrichment.filter(
    (pp) => !(pp.product.inStock === true && pp.product.price === null)
  );
  const enrichmentCandidates = [...withStockNoPrice, ...rest].slice(0, 10);

  if (enrichmentCandidates.length > 0) {
    const enrichmentPromises = enrichmentCandidates.map((pp) =>
      fetchProductPageMetadata(pp.link).then((meta) => ({
        link: pp.link,
        meta,
      }))
    );

    const enrichmentResults = await Promise.allSettled(enrichmentPromises);
    const enrichmentMap = new Map<string, PageMetadata>();

    for (const result of enrichmentResults) {
      if (result.status === "fulfilled") {
        enrichmentMap.set(result.value.link, result.value.meta);
      }
    }

    for (const pp of partialProducts) {
      const meta = enrichmentMap.get(pp.link);
      if (!meta) continue;
      pp.product.image = pp.product.image || meta.image;
      pp.product.price = pp.product.price ?? meta.price;
      pp.product.currency = pp.product.currency || meta.currency;
      pp.product.rating = pp.product.rating ?? meta.rating;
      pp.product.reviewCount = pp.product.reviewCount ?? meta.reviewCount;
      pp.product.inStock = pp.product.inStock ?? meta.inStock;
      pp.product.brand = pp.product.brand || meta.brand;
      pp.product.city = pp.product.city || meta.city;
      pp.product.state = pp.product.state || meta.state;
      pp.product.countryName = pp.product.countryName || meta.countryName;
      if (meta.description && !pp.product.description) {
        pp.product.description = meta.description;
      }
    }
  }

  // Compute quality scores
  return partialProducts.map((pp) => {
    const p = pp.product;
    p.qualityScore = computeQualityScoreLocal(p.rating, p.reviewCount, p.price);
    return p;
  });
}

// --- Exported: Retailer Site Search (9 specified sites via CSE) ---

export async function searchGoogleCSERetailers(query: string): Promise<Product[]> {
  const apiKey = process.env.GOOGLE_CSE_API_KEY;
  const cx = process.env.GOOGLE_CSE_CX;

  if (!apiKey || !cx) {
    console.log("GOOGLE_CSE_API_KEY or GOOGLE_CSE_CX not set, skipping Google CSE retailer search");
    return [];
  }

  // Force NA context in search query
  const searchQuery = query.toLowerCase().includes("non-alcoholic")
    ? query
    : `non-alcoholic ${query}`;

  const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(apiKey)}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(searchQuery)}&num=10`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error("Google CSE API error:", response.status);
      return [];
    }

    const data: GoogleCSEResponse = await response.json();

    if (!data.items || data.items.length === 0) return [];

    const naItems = data.items.filter((item) =>
      isNonAlcoholicCSE(item.title, item.snippet)
    );
    if (naItems.length === 0) return [];

    const partialProducts = buildProductsFromCSEItems(naItems, "cse");
    return enrichAndFinalize(partialProducts);
  } catch (error) {
    console.error("Google CSE retailer search error:", error);
    return [];
  }
}

// --- Exported: General Web Search (supermarkets, stores, vineyards) ---

export async function searchGoogleCSEGeneral(query: string): Promise<Product[]> {
  const apiKey = process.env.GOOGLE_CSE_API_KEY;
  const cx = process.env.GOOGLE_CSE_CX;

  if (!apiKey || !cx) {
    return [];
  }

  // Broader query targeting stores, supermarkets, vineyards
  const searchQuery = query.toLowerCase().includes("non-alcoholic")
    ? `${query} buy wine store`
    : `non-alcoholic ${query} buy wine store`;

  const url = `https://www.googleapis.com/customsearch/v1?key=${encodeURIComponent(apiKey)}&cx=${encodeURIComponent(cx)}&q=${encodeURIComponent(searchQuery)}&num=10`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error("Google CSE general search error:", response.status);
      return [];
    }

    const data: GoogleCSEResponse = await response.json();

    if (!data.items || data.items.length === 0) return [];

    const naItems = data.items.filter((item) =>
      isNonAlcoholicCSE(item.title, item.snippet)
    );
    if (naItems.length === 0) return [];

    const partialProducts = buildProductsFromCSEItems(naItems, "cse-general");
    return enrichAndFinalize(partialProducts);
  } catch (error) {
    console.error("Google CSE general search error:", error);
    return [];
  }
}
