"use client";

import { useState } from "react";
import SearchForm from "@/components/SearchForm";
import ResultsList from "@/components/ResultsList";
import ProductCard from "@/components/ProductCard";
import { LocationResult, GeocodedLocation, SearchRadius } from "@/types";
import { Product } from "@/lib/products";

type SearchTab = "nearby" | "online";

export default function Home() {
  const [activeTab, setActiveTab] = useState<SearchTab>("nearby");

  // Nearby search state
  const [results, setResults] = useState<LocationResult[]>([]);
  const [searchedLocation, setSearchedLocation] =
    useState<GeocodedLocation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [locationProducts, setLocationProducts] = useState<Product[]>([]);
  const [isLoadingProductsForLocations, setIsLoadingProductsForLocations] =
    useState(false);

  // Nearby filter/sort state
  const [nearbyShowNaWineOnly, setNearbyShowNaWineOnly] = useState(false);
  const [nearbySortBy, setNearbySortBy] = useState<
    "distance" | "name-asc" | "name-desc" | "category-asc" | "category-desc"
  >("distance");
  const [nearbyCategoryFilter, setNearbyCategoryFilter] = useState<string | null>(null);
  const [nearbyRadiusFilter, setNearbyRadiusFilter] = useState<number | null>(null);

  // Product search state
  const [products, setProducts] = useState<Product[]>([]);
  const [productQuery, setProductQuery] = useState("");
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);
  const [hasSearchedProducts, setHasSearchedProducts] = useState(false);
  const [wineTypeFilter, setWineTypeFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"relevance" | "score" | "price-low" | "price-high">("relevance");
  const [minRating, setMinRating] = useState<number>(0);

  const handleNearbySearch = async (location: string, radius: SearchRadius) => {
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        location,
        radius: radius.toString(),
      });

      const response = await fetch(`/api/search?${params}`);
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "An error occurred");
        setResults([]);
        setSearchedLocation(null);
      } else {
        setResults(data.results);
        setSearchedLocation(data.searchedLocation);
        setError(null);
      }
    } catch {
      setError("Failed to connect. Please check your internet connection.");
      setResults([]);
      setSearchedLocation(null);
      setLocationProducts([]);
    } finally {
      setIsLoading(false);
      setHasSearched(true);
    }
  };

  // Detect wine type from a search query string
  function detectWineTypeFromQuery(q: string): string | null {
    const lower = q.toLowerCase();
    if (/\brosé\b|\brose\b/.test(lower)) return "rosé";
    if (/\bsparkling\b/.test(lower)) return "sparkling";
    if (/\bwhite\b/.test(lower)) return "white";
    if (/\bred\b/.test(lower)) return "red";
    return null;
  }

  const doProductSearch = async (query: string) => {
    if (!query.trim()) return;

    setIsLoadingProducts(true);
    setProductError(null);
    setSortBy("relevance");
    setMinRating(0);

    // Auto-set wine type filter based on search query
    const detectedType = detectWineTypeFromQuery(query);
    setWineTypeFilter(detectedType);

    try {
      const params = new URLSearchParams({ q: query.trim() });
      const response = await fetch(`/api/products?${params}`);
      const data = await response.json();

      if (!response.ok) {
        setProductError(data.error || "An error occurred");
        setProducts([]);
      } else {
        setProducts(data.products);
        setProductError(null);
      }
    } catch {
      setProductError("Failed to connect. Please check your internet connection.");
      setProducts([]);
    } finally {
      setIsLoadingProducts(false);
      setHasSearchedProducts(true);
    }
  };

  const handleProductSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    doProductSearch(productQuery);
  };

  // Get unique location categories from results
  const nearbyCategories = Array.from(
    new Set(results.map((r) => r.locationType).filter(Boolean))
  ).sort() as string[];

  // Compute filtered + sorted nearby results
  const filteredSortedNearby = results
    .filter((r) => !nearbyShowNaWineOnly || r.hasNaWine)
    .filter((r) => !nearbyCategoryFilter || r.locationType === nearbyCategoryFilter)
    .filter((r) => !nearbyRadiusFilter || (r.distance ?? 0) <= nearbyRadiusFilter)
    .slice()
    .sort((a, b) => {
      if (nearbySortBy === "name-asc") return a.name.localeCompare(b.name);
      if (nearbySortBy === "name-desc") return b.name.localeCompare(a.name);
      if (nearbySortBy === "category-asc") {
        return (a.locationType || "").localeCompare(b.locationType || "");
      }
      if (nearbySortBy === "category-desc") {
        return (b.locationType || "").localeCompare(a.locationType || "");
      }
      // Default: distance — ensure numeric comparison
      const distA = typeof a.distance === "number" ? a.distance : 0;
      const distB = typeof b.distance === "number" ? b.distance : 0;
      return distA - distB;
    });

  // Compute filtered + sorted products
  const filteredSortedProducts = products
    .filter((p) => !wineTypeFilter || p.wineType === wineTypeFilter)
    .filter((p) => minRating === 0 || (p.rating !== null && p.rating >= minRating))
    .slice()
    .sort((a, b) => {
      if (sortBy === "score") {
        if (a.qualityScore !== null && b.qualityScore !== null) return b.qualityScore - a.qualityScore;
        if (a.qualityScore !== null) return -1;
        if (b.qualityScore !== null) return 1;
        return 0;
      }
      if (sortBy === "price-low") {
        if (a.price !== null && b.price !== null) return a.price - b.price;
        if (a.price !== null) return -1;
        if (b.price !== null) return 1;
        return 0;
      }
      if (sortBy === "price-high") {
        if (a.price !== null && b.price !== null) return b.price - a.price;
        if (a.price !== null) return -1;
        if (b.price !== null) return 1;
        return 0;
      }
      return 0;
    });

  return (
    <main className="min-h-screen py-12 px-4">
      {/* Header — always centered and constrained */}
      <div className="max-w-2xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-wine-900 mb-2">WineWorth</h1>
          <p className="text-gray-600 text-lg">
            Find non-alcoholic wine anywhere
          </p>
        </header>

        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex rounded-lg border border-gray-200 p-1 bg-gray-50">
            <button
              onClick={() => setActiveTab("nearby")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === "nearby"
                  ? "bg-white text-wine-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Find Nearby
            </button>
            <button
              onClick={() => setActiveTab("online")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeTab === "online"
                  ? "bg-white text-wine-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Shop Online
            </button>
          </div>
        </div>
      </div>

      {/* Nearby Search Tab — narrow */}
      {activeTab === "nearby" && (
        <div className="max-w-2xl mx-auto">
          <SearchForm onSearch={handleNearbySearch} isLoading={isLoading} />

          {/* Filter & Sort Controls — shown after search */}
          {hasSearched && results.length > 0 && !isLoading && (
            <div className="mt-6 mb-4 bg-gray-50 rounded-xl p-3 sm:p-4">
              {/* Mobile: Stack vertically, Desktop: Flex row */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center gap-2 sm:gap-3">
                {/* NA Wine Only Toggle — full width on mobile */}
                <button
                  type="button"
                  onClick={() => setNearbyShowNaWineOnly(!nearbyShowNaWineOnly)}
                  className={`col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 text-sm sm:text-xs font-medium rounded-lg sm:rounded-full border transition-colors ${
                    nearbyShowNaWineOnly
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-emerald-300"
                  }`}
                >
                  <svg className="w-4 h-4 sm:w-3.5 sm:h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  NA Wine Available
                </button>

                {/* Category Filter */}
                {nearbyCategories.length > 1 && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5">
                    <label htmlFor="categoryFilter" className="text-xs text-gray-500 font-medium">
                      Category
                    </label>
                    <select
                      id="categoryFilter"
                      value={nearbyCategoryFilter || ""}
                      onChange={(e) => setNearbyCategoryFilter(e.target.value || null)}
                      className="text-sm sm:text-xs border border-gray-200 rounded-lg px-3 py-2 sm:px-2 sm:py-1.5 bg-white text-gray-700 focus:ring-2 focus:ring-wine-900 focus:border-wine-900 outline-none cursor-pointer"
                    >
                      <option value="">All</option>
                      {nearbyCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Radius Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5">
                  <label htmlFor="radiusFilter" className="text-xs text-gray-500 font-medium">
                    Within
                  </label>
                  <select
                    id="radiusFilter"
                    value={nearbyRadiusFilter ?? ""}
                    onChange={(e) => setNearbyRadiusFilter(e.target.value ? Number(e.target.value) : null)}
                    className="text-sm sm:text-xs border border-gray-200 rounded-lg px-3 py-2 sm:px-2 sm:py-1.5 bg-white text-gray-700 focus:ring-2 focus:ring-wine-900 focus:border-wine-900 outline-none cursor-pointer"
                  >
                    <option value="">Any</option>
                    <option value="5">5 mi</option>
                    <option value="10">10 mi</option>
                    <option value="25">25 mi</option>
                  </select>
                </div>

                {/* Sort Dropdown */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5">
                  <label htmlFor="nearbySortBy" className="text-xs text-gray-500 font-medium">
                    Sort
                  </label>
                  <select
                    id="nearbySortBy"
                    value={nearbySortBy}
                    onChange={(e) => setNearbySortBy(e.target.value as typeof nearbySortBy)}
                    className="text-sm sm:text-xs border border-gray-200 rounded-lg px-3 py-2 sm:px-2 sm:py-1.5 bg-white text-gray-700 focus:ring-2 focus:ring-wine-900 focus:border-wine-900 outline-none cursor-pointer"
                  >
                    <option value="distance">Distance</option>
                    <option value="name-asc">Name A-Z</option>
                    <option value="name-desc">Name Z-A</option>
                    <option value="category-asc">Category A-Z</option>
                    <option value="category-desc">Category Z-A</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <ResultsList
            results={filteredSortedNearby}
            searchedLocation={searchedLocation}
            isLoading={isLoading}
            error={error}
            hasSearched={hasSearched}
            products={locationProducts}
            isLoadingProducts={isLoadingProductsForLocations}
          />
        </div>
      )}

      {/* Online Search Tab — wider for grid */}
      {activeTab === "online" && (
        <>
          {/* Search form stays narrow / centered */}
          <div className="max-w-md mx-auto">
            <form id="productSearchForm" onSubmit={handleProductSearch} className="w-full">
              <div className="mb-4">
                <label
                  htmlFor="productQuery"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Search for NA wine products
                </label>
                <input
                  type="text"
                  id="productQuery"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="e.g., sparkling wine, red wine, Fre..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-wine-900 focus:border-wine-900 outline-none transition-colors text-gray-900 placeholder-gray-400"
                  disabled={isLoadingProducts}
                />
              </div>

              {/* Quick Search Buttons */}
              <div className="flex flex-wrap gap-2 mb-4 justify-center">
                {["Red Wine", "White Wine", "Sparkling", "Rosé"].map((category) => (
                  <button
                    key={category}
                    type="button"
                    disabled={isLoadingProducts}
                    onClick={() => {
                      const q = category.toLowerCase();
                      setProductQuery(q);
                      doProductSearch(q);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-full border border-gray-200 text-gray-600 hover:border-wine-300 hover:text-wine-800 hover:bg-wine-50 transition-colors disabled:opacity-50"
                  >
                    {category}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={isLoadingProducts}
                  onClick={() => {
                    setProductQuery("wine");
                    doProductSearch("wine");
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-full border border-wine-200 text-wine-700 bg-wine-50 hover:bg-wine-100 transition-colors disabled:opacity-50"
                >
                  Browse All
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoadingProducts || !productQuery.trim()}
                className="w-full py-3 px-4 bg-wine-900 text-white font-semibold rounded-lg hover:bg-wine-800 focus:ring-2 focus:ring-wine-900 focus:ring-offset-2 outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoadingProducts ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="animate-spin h-5 w-5"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Searching...
                  </span>
                ) : (
                  "Search Products"
                )}
              </button>
            </form>
          </div>

          {/* Product Results — full-width grid */}
          <div className="max-w-6xl mx-auto mt-8">
            {isLoadingProducts && (
              <div className="text-center py-12">
                <div className="inline-flex flex-col items-center gap-3">
                  <svg
                    className="animate-spin h-8 w-8 text-wine-600"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <p className="text-gray-500 font-medium">Searching for NA wine products...</p>
                  <p className="text-gray-400 text-sm">Checking WineWorth Catalog, Wine.com, Vivino, Amazon &amp; more</p>
                </div>
              </div>
            )}

            {productError && (
              <div className="text-center">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-w-md mx-auto">
                  <p className="text-red-700">{productError}</p>
                </div>
              </div>
            )}

            {!isLoadingProducts && !productError && hasSearchedProducts && products.length === 0 && (
              <div className="text-center">
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 max-w-md mx-auto">
                  <p className="text-gray-600">
                    No non-alcoholic wine products found for &quot;{productQuery}&quot;.
                  </p>
                  <p className="text-gray-500 text-sm mt-2">
                    Try different keywords like &quot;sparkling&quot;, &quot;red&quot;, or a brand name.
                  </p>
                </div>
              </div>
            )}

            {!isLoadingProducts && products.length > 0 && (
              <>
                {/* Results count */}
                <div className="text-center mb-4">
                  <p className="text-gray-600">
                    Found{" "}
                    <span className="font-semibold text-gray-900">
                      {filteredSortedProducts.length}
                    </span>{" "}
                    NA wine {filteredSortedProducts.length === 1 ? "product" : "products"}
                  </p>
                </div>

                {/* Filters & Sort — mobile-friendly layout */}
                <div className="bg-gray-50 rounded-xl p-3 sm:p-4 mb-6">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {/* Wine Type Filters */}
                    {products.some((p) => p.wineType) && (
                      <>
                        <button
                          type="button"
                          onClick={() => setWineTypeFilter(null)}
                          className={`px-3 py-2 sm:py-1.5 text-sm sm:text-xs font-medium rounded-lg sm:rounded-full border transition-colors ${
                            !wineTypeFilter
                              ? "border-wine-600 bg-wine-900 text-white"
                              : "border-gray-200 bg-white text-gray-600 hover:border-wine-300"
                          }`}
                        >
                          All
                        </button>
                        {["red", "white", "sparkling", "rosé"].map((type) => {
                          const count = products.filter((p) => p.wineType === type).length;
                          if (count === 0) return null;
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setWineTypeFilter(type)}
                              className={`px-3 py-2 sm:py-1.5 text-sm sm:text-xs font-medium rounded-lg sm:rounded-full border transition-colors ${
                                wineTypeFilter === type
                                  ? type === "red" ? "border-red-600 bg-red-600 text-white" :
                                    type === "white" ? "border-amber-500 bg-amber-100 text-amber-800" :
                                    type === "sparkling" ? "border-sky-500 bg-sky-100 text-sky-800" :
                                    "border-pink-500 bg-pink-100 text-pink-800"
                                  : "border-gray-200 bg-white text-gray-600 hover:border-wine-300"
                              }`}
                            >
                              {type.charAt(0).toUpperCase() + type.slice(1)} ({count})
                            </button>
                          );
                        })}
                      </>
                    )}
                  </div>

                  {/* Second row: Rating + Sort */}
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-3 pt-3 border-t border-gray-200">
                    {/* Rating Filter */}
                    {products.some((p) => p.rating !== null) && (
                      <div className="flex items-center gap-1">
                        <svg className="w-4 h-4 sm:w-3 sm:h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        {[0, 3, 3.5, 4, 4.5].map((threshold) => (
                          <button
                            key={threshold}
                            type="button"
                            onClick={() => setMinRating(threshold)}
                            className={`px-2 py-1.5 sm:py-1 text-sm sm:text-xs font-medium rounded-lg sm:rounded-full border transition-colors ${
                              minRating === threshold
                                ? "border-amber-500 bg-amber-50 text-amber-800"
                                : "border-gray-200 bg-white text-gray-500 hover:border-amber-300 hover:text-amber-700"
                            }`}
                          >
                            {threshold === 0 ? "Any" : `${threshold}+`}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Sort Dropdown */}
                    <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
                      <label htmlFor="sortBy" className="text-xs text-gray-500 font-medium">Sort:</label>
                      <select
                        id="sortBy"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                        className="text-sm sm:text-xs border border-gray-200 rounded-lg px-3 py-2 sm:px-2 sm:py-1.5 bg-white text-gray-700 focus:ring-2 focus:ring-wine-900 focus:border-wine-900 outline-none cursor-pointer"
                      >
                        <option value="relevance">Relevance</option>
                        <option value="score">WineWorth Score</option>
                        <option value="price-low">Price: Low-High</option>
                        <option value="price-high">Price: High-Low</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* ── Product Grid ── */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredSortedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} filterWineType={wineTypeFilter} />
                  ))}
                </div>
              </>
            )}

            {!hasSearchedProducts && (
              <div className="text-center text-gray-500 mt-4">
                <p>Search for non-alcoholic wine products from online retailers</p>
                <p className="text-sm mt-2 text-gray-400">
                  Data from WineWorth Catalog, Wine.com, Vivino, Amazon, Open Food Facts{process.env.NEXT_PUBLIC_HAS_RAPIDAPI === "true" ? ", and Walmart" : ""}
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Footer */}
      <footer className="mt-16 text-center text-sm text-gray-400">
        <p>Helping you find great non-alcoholic wine options</p>
      </footer>
    </main>
  );
}
