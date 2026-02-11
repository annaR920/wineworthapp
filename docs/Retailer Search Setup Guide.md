# Retailer Search Setup Guide

This guide explains the Google Custom Search (CSE) integration that searches wine retail sites and the broader web for non-alcoholic wine products.

---

## What Changed

### Search Enhancements
The app now runs **two Google CSE searches** in addition to existing sources:

1. **Retailer Search** — targets these 9 specific wine sites:

| Site | What It Is |
|------|------------|
| wine.com | Major US wine retailer |
| vivino.com | Wine community and marketplace |
| wine-searcher.com | Wine price comparison engine |
| nakedwines.com | UK/US wine subscription retailer |
| wines.com | Online wine retailer |
| totalwine.com | Large US wine and spirits chain |
| klwines.com | K&L Wine Merchants (specialty retailer) |
| cellartracker.com | Wine review and tracking community |
| decanter.com | Wine media, reviews, and awards |

2. **General Web Search** — finds NA wine products from supermarkets, warehouses, stores, and vineyards across the entire web

### Display Enhancements
- **Location**: Products now show city, state, and country when available (USA format: City, State, Country; international: City, Country)
- **Stores**: Products show which stores carry them (e.g., "Wine.com", "Total Wine", "Walmart")
- **Description**: A brief product description is now visible on the card without expanding
- **Local Images**: Products without images now use wine-type-matched photos from `img/wines/` instead of external Unsplash URLs. Images are matched by wine type (red, white, rosé, sparkling) and avoid repeating the same image on adjacent products.

---

## How It Works

1. When a user searches in the "Shop Online" tab, the app runs **6 search sources in parallel**
2. Two sources use the **Google Custom Search JSON API**:
   - One restricted to the 9 wine retailer domains
   - One searching the broader web for stores, supermarkets, and vineyards
3. Google returns search results including titles, snippets, URLs, and structured data (prices, ratings, images, location data)
4. Results are filtered to include only non-alcoholic products (using keyword matching)
5. Location (city, state, country) is extracted from structured data (pagemap postal addresses, metatags, snippets)
6. Store names are detected from URLs and snippet text
7. For results missing price, rating, or image, the app fetches the product page and parses **JSON-LD** and **OpenGraph** metadata
8. Products without images are assigned local wine photos from `public/img/wines/`, matched by wine type

---

## Setup Instructions

You need to complete 3 steps before this feature works.

### Step 1: Enable the Custom Search API

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your existing project (the same one used for the Geocoding API)
3. Open the navigation menu > **APIs & Services** > **Library**
4. Search for **"Custom Search API"**
5. Click the result and click the blue **Enable** button

### Step 2: Create a Programmable Search Engine

1. Go to [Programmable Search Engine](https://programmablesearchengine.google.com/controlpanel/all)
2. Click **Add** to create a new search engine
3. Under **"Sites to search"**, add all of these domains (one per line). The first 9 are wine-specific retailers; the rest are supermarkets, warehouses, and grocery chains:
   ```
   wine.com
   vivino.com
   wine-searcher.com
   nakedwines.com
   wines.com
   totalwine.com
   klwines.com
   cellartracker.com
   decanter.com
   walmart.com
   target.com
   amazon.com
   costco.com
   kroger.com
   wholefoodsmarket.com
   traderjoes.com
   safeway.com
   instacart.com
   drizly.com
   bevmo.com
   gopuff.com
   thefreshmarket.com
   heb.com
   wegmans.com
   albertsons.com
   publix.com
   meijer.com
   sprouts.com
   freshdirect.com
   ```
4. Give it a name (e.g., `WineWorth Retailer Search`)
5. Click **Create**
6. On the overview page, find the **Search engine ID** (it looks like a long string of letters and numbers with colons)
7. Copy this ID — you will need it in Step 3

> **Note**: "Search the entire web" has been deprecated by Google. Instead, all the specific store and supermarket domains are included in the list above. You can add or remove domains at any time from the CSE control panel under **Edit search engine** > **Sites to search**.

### Step 3: Add Environment Variables

Open (or create) the `.env.local` file in your project root and add these two lines:

```
GOOGLE_CSE_API_KEY=your_api_key_here
GOOGLE_CSE_CX=your_search_engine_id_here
```

**Notes:**
- `GOOGLE_CSE_API_KEY` can be the same key you use for geocoding, or a separate one. If reusing your geocoding key, make sure it is not restricted to only the Geocoding API (update the key's API restrictions to also allow Custom Search API).
- `GOOGLE_CSE_CX` is the Search engine ID from Step 2.
- Restart your dev server after adding these variables.

---

## Free Tier Limits

The Google Custom Search JSON API provides **100 free queries per day**. Each user search in the app uses **2 queries** (one for retailer sites, one for general web). So you get approximately **50 user searches per day** on the free tier.

If you exceed the limit:
- Both CSE searches return no results (graceful degradation)
- All other search sources (catalog, Open Food Facts, RapidAPI) continue working normally
- The limit resets at midnight Pacific Time

If you need more capacity, Google offers a paid tier at $5 per 1,000 additional queries.

---

## How Products Are Extracted

### From Google Search Results (fast)
Google's CSE returns structured data (called `pagemap`) extracted from each page. This often includes:
- Product name, image, and description
- Price and currency
- Aggregate ratings and review counts
- Stock availability
- Postal address / location data
- Organization / store names

### From Product Page Scraping (for missing data)
If the Google results are missing price, rating, or image, the app fetches the actual product page and looks for:
1. **JSON-LD** (`<script type="application/ld+json">`) — most e-commerce sites embed structured product data in this format, including seller location
2. **OpenGraph meta tags** (`og:title`, `og:image`, `og:price:amount`, geo tags, etc.)

Page scraping is limited to 5 products per search to keep response times fast (5-second timeout per page).

### Fallback Images
Products without images are automatically assigned a local wine photo from `public/img/wines/`. The assignment works as follows:
- The image is matched to the wine type (red, white, rosé, sparkling)
- A hash of the product name picks which image from the pool, ensuring adjacent products get different images
- If the wine type is unknown, a default image is used

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| No results from CSE | Check that `GOOGLE_CSE_API_KEY` and `GOOGLE_CSE_CX` are set in `.env.local`. Restart the dev server. |
| Console says "GOOGLE_CSE_API_KEY or GOOGLE_CSE_CX not set" | The environment variables are missing or misspelled. Double-check `.env.local`. |
| Console says "Google CSE API error: 403" | The Custom Search API may not be enabled, or the API key is restricted. Revisit Step 1 and check your key's API restrictions. |
| Console says "Google CSE API error: 429" | You've exceeded the 100 queries/day free tier. Wait until midnight PT or upgrade to a paid plan. |
| No results from general web search | Make sure "Search the entire web" is enabled in your CSE settings. |
| Results missing location data | Location data depends on the retailer page having structured data (postal address, geo tags). Many online-only retailers don't include location. |
| Results missing prices/images | The product page may block scraping or use JavaScript rendering. The product is still shown with available data and a local fallback image. |
| Same placeholder image on adjacent products | This is minimized by the hash-based selection. With 4 images per wine type, collisions are rare. |

---

## Files Summary

| File | Change |
|------|--------|
| `lib/googleCSESearch.ts` | Modified — added general web search, location extraction, store detection |
| `lib/products.ts` | Modified — added 4 optional fields to Product interface, added general search to pipeline |
| `components/ProductCard.tsx` | Modified — local wine images, display location/stores/description on card |
| `public/img/wines/` | New — 14 wine photos copied from `img/wines/` with cleaned filenames |
| `docs/Retailer Search Setup Guide.md` | Modified — this document, updated with new features |
