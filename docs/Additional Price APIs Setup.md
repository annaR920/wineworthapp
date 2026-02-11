# Additional Price & Retailer APIs Setup

The app can use the following optional APIs to improve **price** and **multi-retailer** data. No layout or display changes—only more data sources are queried and merged into the same product results.

Add these variables to `.env.local` as needed. If a variable is not set, that source is skipped.

---

## Optional environment variables

| Variable | Source | Purpose |
|----------|--------|--------|
| `PRICESAPI_KEY` | [PricesAPI](https://pricesapi.io/) | Search + multi-retailer offers (search then offers per product). Free tier: 1,000 calls/month. |
| `RAPIDAPI_KEY` | Already used for Walmart & general search | Also used for: **Price Comparison** (multi-retailer), **Amazon** store search, **Target** store search. Subscribe to [Price Comparison API](https://rapidapi.com/pricecomparisonapi/api/price-comparison1) on RapidAPI if you want that source. |
| `WINE_SEARCHER_API_KEY` | [Wine-Searcher Trade API](https://www.wine-searcher.com/trade/api) | Wine-focused multi-retailer prices (when you have API access). Optional `WINE_SEARCHER_BASE_URL` if your endpoint differs (default: `https://api.wine-searcher.com`). |
| `PRICEAPI_TOKEN` | [Price API](https://www.priceapi.com/) | Keyword search → async job → multi-retailer offers (Google Shopping, etc.). Job is polled with a timeout. |

---

## What runs when

- **PricesAPI** – Runs if `PRICESAPI_KEY` is set. Search + up to 3 product offer fetches per query.
- **RapidAPI Price Comparison** – Runs if `RAPIDAPI_KEY` is set. Uses host `price-comparison1.p.rapidapi.com`; subscribe to that API on RapidAPI if you get 403/404.
- **Wine-Searcher** – Runs if `WINE_SEARCHER_API_KEY` is set. Adjust `WINE_SEARCHER_BASE_URL` to match the API you receive from Wine-Searcher.
- **Price API (priceapi.com)** – Runs if `PRICEAPI_TOKEN` is set. Creates a job, polls until finished (up to ~22s), then merges offers.
- **Amazon / Target** – Run if `RAPIDAPI_KEY` is set. Use the same [Real-Time Product Search](https://rapidapi.com/letscrape-6bRBa3QguO5/api/real-time-product-search) API with `store=amazon` and `store=target`.

---

## Merge behavior

Results from all sources (including existing Google CSE, catalog, Open Food Facts, Walmart, etc.) are **merged by product name**: same name → one product with **combined retailers** and the **lowest price** among retailers. No layout or display logic is changed; the existing product cards and detail views show the merged `retailers` and `price` as before.

---

## Files

| File | Role |
|------|------|
| `lib/priceSources.ts` | PricesAPI, RapidAPI Price Comparison, Wine-Searcher, Price API, Amazon, Target. |
| `lib/products.ts` | Imports and calls these sources in `searchNAWineProducts`, merges by name. |

See **Retailer Price and Stock – Additional Services.md** for the full rationale and alternatives.
