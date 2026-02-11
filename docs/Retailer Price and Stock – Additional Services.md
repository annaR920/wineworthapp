# Retailer Price & Stock: Why Some Show No Price and What to Add

Many retailers appear in search with "in stock" but **no price** because the current pipeline only gets data from (1) Google Custom Search results and (2) limited page scraping. This doc explains why and what additional search or services can make retailer information (especially price) more accessible.

---

## Why Prices Are Often Missing

| Cause | What happens |
|-------|----------------|
| **Google CSE** | Returns title, snippet, URL, and `pagemap` (product/offer/meta). Many retailers don’t expose price in meta tags or structured data that Google indexes. |
| **Page enrichment** | For results missing price/rating/image, the app fetches the product URL and parses JSON-LD and OpenGraph. Only a **limited number** of URLs are enriched per search to keep latency low. |
| **No structured data** | If the retailer page has no `application/ld+json` Product/offers or `og:price:amount`, we can’t extract price from the initial HTML. |
| **JavaScript-rendered price** | Some sites render price only in the client. Our server-side fetch gets static HTML, so we never see that price. |
| **One result per retailer** | Each CSE hit is one URL (one retailer). We don’t query multiple retailers for the *same* product, so we only show one link per product unless we add more data sources. |

So: **“In stock”** often comes from snippet text or availability in structured data; **price** often needs either better structured data on the page or a dedicated product/price API.

---

## Additional Services & Approaches

Use these to improve **price** and **retailer** coverage so “all retailer information” is more accessible.

### 1. **Wine-Searcher API** (trade / B2B)

- **What:** Wine-Searcher aggregates prices and availability across many wine retailers.
- **Use:** Query by wine name/brand to get multiple retailer listings with prices.
- **Pros:** Strong fit for wine; multi-retailer prices in one call.
- **Cons:** API is trade-oriented; pricing and access via [wine-searcher.com/trade/api](https://www.wine-searcher.com/trade/api).
- **Action:** If you have or can get API access, add a `searchWineSearcher()` in `lib/products.ts` and merge results (e.g. attach retailer + price to existing products or create new product entries).

### 2. **WineStreet API**

- **What:** Wine market data API: metadata, pricing, availability.
- **Use:** Another source for wine-specific price/retailer data.
- **Pros:** Wine-focused; daily refresh; clear tiers (e.g. £100–500/month).
- **Cons:** Paid; need to evaluate coverage of NA wines.
- **Action:** If budget allows, add as an optional source and merge prices/retailers into your `Product` / `RetailerLink` model.

### 3. **RapidAPI product / price comparison APIs**

You already use:

- **Real-Time Product Search** (Google Shopping–style) — sometimes has price, sometimes not.
- **Walmart** — Walmart-specific.

To get **more retailers and prices**:

- **Price Comparison / Product Search** APIs on RapidAPI (e.g. “Price Comparison”, “Product Item Search Price Comparison”) that return multiple offers per product.
- **Integration:** Add a new search function (e.g. `searchRapidAPIPriceComparison(query)`) that returns products with `retailers: RetailerLink[]` (retailer name, url, price). Merge by product name or ID; prefer results that include price.

### 4. **Standalone price / product APIs**

- **PricesAPI (pricesapi.io):** 100+ retailers, real-time pricing; free tier (e.g. 1,000 calls/month); paid from ~$49/month.
- **Price API (priceapi.com):** E‑commerce data from major retailers and marketplaces in many countries; product details, ratings, seller info.
- **Use:** Query by product name or identifier; get back offers with retailer and price. Map responses to your `Product` and `RetailerLink`; merge into existing search results so the same product can show multiple retailers with prices.

### 5. **Retailer-specific APIs**

For maximum accuracy **per retailer**:

- **Amazon:** Product Advertising API (or similar) — needs approval; returns price and availability for Amazon.
- **Walmart:** You already use RapidAPI; ensure you’re mapping price and “in stock” from the response.
- **Total Wine / BevMo / regional chains:** Check if they offer a public or partner API or an affiliate program with product/price feeds.

Adding even one or two retailer-specific integrations will make “retailer information” more complete for those stores (price + stock).

### 6. **Improve existing page enrichment (code-side)**

Without new APIs, you can still get more prices from the same CSE results:

- **Increase enrichment limit:** Today only a few (e.g. 5) product pages are fetched per search. Increase to 10–15, or make it configurable, so more “in stock” results get a chance to yield price from JSON-LD/OG.
- **Prioritize “in stock” when enriching:** When choosing which results to enrich, prefer those that have `inStock: true` but `price: null`, so you fill prices where availability is already indicated.
- **Parse more JSON-LD shapes:** Some sites use `offers.lowPrice` / `offers.highPrice` instead of `offers.price`. Parse these in `fetchProductPageMetadata` and set `price` (e.g. use `lowPrice` when present).
- **Optional (heavy):** For a few critical retailers, use a headless browser (Puppeteer/Playwright) to render JS and then extract price; only for high-value domains to control cost and latency.

The codebase has been updated to increase the enrichment limit and to parse `lowPrice` / `highPrice` in JSON-LD where available.

### 7. **Keep “Check price” and retailer link**

- Many retailers will never expose price programmatically. Always show the **retailer link** (e.g. “Check price at Wine.com”) so users can open the store and see price/stock there. That way “all retailer information” remains **accessible** even when our data is incomplete.

---

## Summary Table

| Approach | What it improves | Effort | Cost |
|----------|------------------|--------|------|
| Wine-Searcher API | Multi-retailer wine prices | Medium (new API client) | Contact vendor |
| WineStreet API | Wine pricing / market data | Medium | Paid tiers |
| RapidAPI price comparison | More retailers + prices per product | Low–medium | RapidAPI plan |
| PricesAPI / Price API | Multi-retailer product prices | Medium | Free tier + paid |
| Retailer-specific APIs | Accurate price/stock per retailer | High per retailer | Varies |
| More page enrichment + better parsing | More prices from current CSE results | Low (code only) | None |
| “Check price” link | User can see price on retailer site | Done in UI | None |

---

## Recommended order

1. **Short term (no new APIs):** Increase enrichment limit, prioritize “in stock” for enrichment, and parse `lowPrice`/`highPrice` in JSON-LD (already done in code).
2. **Next:** Add one multi-retailer price source (Wine-Searcher if you have access, or a RapidAPI price-comparison / PricesAPI / Price API) and merge results into `Product.retailers` so one product can show multiple retailers with prices.
3. **Optional:** Add one or two retailer-specific APIs (e.g. Amazon, Total Wine) for stores where you want guaranteed price/stock.
4. **Always:** Keep retailer links and “Check price” so every result stays actionable even when price is missing.

This combination will make retailer information (including price where possible) much more accessible while respecting that some retailers will only be “link + check on site.”
