"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import SearchForm from "@/components/SearchForm";
import ResultsList from "@/components/ResultsList";
import OnlineProductCard from "@/components/OnlineProductCard";
import ProductDetail from "@/components/ProductDetail";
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

  // Nearby filter/sort/pagination state
  const [nearbySortBy, setNearbySortBy] = useState<
    "distance" | "name-asc" | "name-desc" | "category-asc" | "category-desc"
  >("distance");
  const [nearbyCategoryFilter, setNearbyCategoryFilter] = useState<string | null>(null);
  const [nearbyPage, setNearbyPage] = useState(0);
  const nearbyItemsPerPage = 6;
  const [searchRadius, setSearchRadius] = useState<SearchRadius>(10);

  // Product search state
  const [products, setProducts] = useState<Product[]>([]);
  const [productQuery, setProductQuery] = useState("");
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);
  const [hasSearchedProducts, setHasSearchedProducts] = useState(false);
  const [wineTypeFilter, setWineTypeFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"relevance" | "score" | "price-low" | "price-high" | "review-low" | "review-high">("relevance");
  const [minRating, setMinRating] = useState<number>(0);

  // Selected product for detail view (Shop Online)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Favorites (Shop Online: product IDs)
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  // Favorite locations (Find Nearby: location IDs as strings)
  const [favoriteLocations, setFavoriteLocations] = useState<Set<string>>(new Set());

  // Favorites filter: when on, list/grid shows only favorite items (per tab)
  const [showFavoritesOnlyOnline, setShowFavoritesOnlyOnline] = useState(false);
  const [showFavoritesOnlyNearby, setShowFavoritesOnlyNearby] = useState(false);

  // Ref for the results scroll container (scroll-to-top targets this when applicable)
  const resultsScrollRef = useRef<HTMLDivElement>(null);
  const scrollResultsToTop = useCallback(() => {
    resultsScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // View mode & pagination (Shop Online)
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");
  const [currentPage, setCurrentPage] = useState(0);

  // Responsive items-per-page (depends on view mode + screen width)
  const getItemsPerPage = useCallback((mode: "list" | "grid") => {
    if (typeof window === "undefined") return mode === "list" ? 5 : 12;
    const w = window.innerWidth;
    if (mode === "list") return w >= 1024 ? 5 : 4;
    if (w >= 1024) return 12;
    if (w >= 640) return 6;
    return 4;
  }, []);

  const [itemsPerPage, setItemsPerPage] = useState(12);

  useEffect(() => {
    const update = () => setItemsPerPage(getItemsPerPage(viewMode));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [getItemsPerPage, viewMode]);

  // Load favorites from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("wineworth-favorites");
      if (saved) setFavorites(new Set(JSON.parse(saved)));
    } catch { /* ignore */ }
  }, []);

  // Load favorite locations from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("wineworth-favorite-locations");
      if (saved) setFavoriteLocations(new Set(JSON.parse(saved)));
    } catch { /* ignore */ }
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem("wineworth-favorites", JSON.stringify(Array.from(next)));
      return next;
    });
  }, []);

  const toggleFavoriteLocation = useCallback((locationId: string) => {
    setFavoriteLocations((prev) => {
      const next = new Set(prev);
      if (next.has(locationId)) next.delete(locationId);
      else next.add(locationId);
      localStorage.setItem("wineworth-favorite-locations", JSON.stringify(Array.from(next)));
      return next;
    });
  }, []);

  // Reset page when filters, sort, view mode, favorites filter, or results change
  useEffect(() => {
    setCurrentPage(0);
  }, [viewMode, wineTypeFilter, minRating, sortBy, showFavoritesOnlyOnline, products]);

  // Reset nearby page when filters, sort, favorites filter, or results change
  useEffect(() => {
    setNearbyPage(0);
  }, [nearbySortBy, nearbyCategoryFilter, showFavoritesOnlyNearby, results]);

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

  // Compute filtered + sorted nearby results (NA wine locations only)
  const filteredSortedNearby = results
    .filter((r) => r.hasNaWine)
    .filter((r) => !nearbyCategoryFilter || r.locationType === nearbyCategoryFilter)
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
      const distA = typeof a.distance === "number" ? a.distance : 0;
      const distB = typeof b.distance === "number" ? b.distance : 0;
      return distA - distB;
    });

  // Apply favorites filter to nearby results (for display)
  const displayNearbyResults = showFavoritesOnlyNearby
    ? filteredSortedNearby.filter((r) => favoriteLocations.has(String(r.id)))
    : filteredSortedNearby;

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
      if (sortBy === "review-low") {
        if (a.rating !== null && b.rating !== null) return a.rating - b.rating;
        if (a.rating !== null) return -1;
        if (b.rating !== null) return 1;
        return 0;
      }
      if (sortBy === "review-high") {
        if (a.rating !== null && b.rating !== null) return b.rating - a.rating;
        if (a.rating !== null) return -1;
        if (b.rating !== null) return 1;
        return 0;
      }
      return 0;
    });

  // Apply favorites filter to products (for display)
  const displayProducts = showFavoritesOnlyOnline
    ? filteredSortedProducts.filter((p) => favorites.has(p.id))
    : filteredSortedProducts;

  return (
    <main
      className="h-screen flex flex-col relative"
      style={{
        backgroundImage: "url('/cocktail-peach-wine.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
      }}
    >
      {/* ── Stationary Header Stack (fixed at top; results scroll below) ── */}
      <div className="flex-none sticky top-0 z-40 bg-canvas">
      <header className="w-full bg-white/95 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Left: Logo + Name + Tagline */}
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="WineWorth logo" className="w-10 h-10" />
            <div>
              <h1 className="text-lg font-bold text-peach-700 tracking-wide">WineWorth</h1>
              <p className="text-gray-500 text-sm">
                Find non-alcoholic wine that suits your taste
              </p>
            </div>
          </div>

          {/* Tab Switcher — right-aligned in max-w-lg so left edge aligns with Search button below */}
          <div className="max-w-lg w-full flex justify-end">
            <div className="inline-flex rounded-full bg-gray-100 p-1">
              <button
                onClick={() => setActiveTab("nearby")}
                className={`px-5 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
                  activeTab === "nearby"
                    ? "bg-gradient-to-r from-peach-400 to-coral-400 text-white shadow-md"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Find Nearby
              </button>
              <button
                onClick={() => setActiveTab("online")}
                className={`px-5 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
                  activeTab === "online"
                    ? "bg-gradient-to-r from-peach-400 to-coral-400 text-white shadow-md"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Shop Online
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Nearby secondary header (search + filters) */}
      {activeTab === "nearby" && (
        <div className="w-full bg-white/95 backdrop-blur-sm border-b border-gray-200">
          <div className="max-w-5xl mx-auto px-4 py-3 space-y-3">
            {/* Search row */}
            <div className="max-w-lg">
              <SearchForm onSearch={handleNearbySearch} isLoading={isLoading} radius={searchRadius} />
            </div>

            {/* Filter row — always visible */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Category Filter */}
              <select
                id="categoryFilter"
                value={nearbyCategoryFilter || ""}
                onChange={(e) => setNearbyCategoryFilter(e.target.value || null)}
                className="text-xs font-medium border border-gray-200 rounded-full px-3 py-1.5 bg-white text-gray-600 focus:ring-2 focus:ring-peach-400 focus:border-peach-400 outline-none cursor-pointer"
              >
                <option value="">All Categories</option>
                {nearbyCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              {/* Radius Dropdown (replaces radius buttons, same values) */}
              <select
                id="radiusFilter"
                value={searchRadius}
                onChange={(e) => {
                  setSearchRadius(Number(e.target.value) as SearchRadius);
                }}
                className="text-xs font-medium border border-gray-200 rounded-full px-3 py-1.5 bg-white text-gray-600 focus:ring-2 focus:ring-peach-400 focus:border-peach-400 outline-none cursor-pointer"
              >
                <option value="5">5 mi</option>
                <option value="10">10 mi</option>
                <option value="25">25 mi</option>
              </select>

              {/* Sort Dropdown */}
              <select
                id="nearbySortBy"
                value={nearbySortBy}
                onChange={(e) => setNearbySortBy(e.target.value as typeof nearbySortBy)}
                className="text-xs font-medium border border-gray-200 rounded-full px-3 py-1.5 bg-white text-gray-600 focus:ring-2 focus:ring-peach-400 focus:border-peach-400 outline-none cursor-pointer"
              >
                <option value="distance">Sort: Distance</option>
                <option value="name-asc">Sort: Name A-Z</option>
                <option value="name-desc">Sort: Name Z-A</option>
                <option value="category-asc">Sort: Category A-Z</option>
                <option value="category-desc">Sort: Category Z-A</option>
              </select>

              {/* Favorites filter — same icon and text as bottom nav */}
              <button
                type="button"
                onClick={() => setShowFavoritesOnlyNearby((v) => !v)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  showFavoritesOnlyNearby
                    ? "bg-gradient-to-r from-peach-400 to-coral-400 text-white shadow-sm"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-peach-200 hover:text-peach-500"
                }`}
                title="Show only favorites"
              >
                <svg className="w-4 h-4" fill={showFavoritesOnlyNearby ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span className="text-[10px] font-semibold">Favorites</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Online secondary header (search + filters) */}
      {activeTab === "online" && !selectedProduct && (
        <div className="w-full bg-white/95 backdrop-blur-sm border-b border-gray-200">
          <div className="max-w-5xl mx-auto px-4 py-3 space-y-3">
            {/* Search row */}
            <div className="max-w-lg">
              <form id="productSearchForm" onSubmit={handleProductSearch} className="w-full">
                <label
                  htmlFor="productQuery"
                  className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider"
                >
                  Search NA wines
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    id="productQuery"
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Search NA wines..."
                    className="flex-1 px-5 py-2.5 border border-gray-200 rounded-full focus:ring-2 focus:ring-peach-300 focus:border-peach-300 outline-none transition-all text-gray-900 placeholder-gray-400 bg-gray-50 text-sm"
                    disabled={isLoadingProducts}
                  />
                  <button
                    type="submit"
                    disabled={isLoadingProducts || !productQuery.trim()}
                    className="px-6 py-2.5 bg-gradient-to-r from-peach-400 to-coral-400 text-white font-semibold rounded-full hover:from-peach-500 hover:to-coral-500 focus:ring-2 focus:ring-peach-400 focus:ring-offset-2 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md text-sm whitespace-nowrap"
                  >
                    {isLoadingProducts ? (
                      <span className="flex items-center gap-2">
                        <svg
                          className="animate-spin h-4 w-4"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Searching...
                      </span>
                    ) : (
                      "Search"
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Filter area — always visible */}
            <div className="space-y-2.5">
              {/* Top row: Wine type filter buttons */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={isLoadingProducts}
                  onClick={() => {
                    setWineTypeFilter(null);
                    setProductQuery("wine");
                    doProductSearch("wine");
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-all disabled:opacity-50 ${
                    !wineTypeFilter
                      ? "border-peach-400 bg-gradient-to-r from-peach-400 to-coral-400 text-white shadow-sm"
                      : "border-gray-200 bg-white text-gray-500 hover:border-peach-200"
                  }`}
                >
                  All
                </button>
                {(["red", "white", "sparkling", "rosé"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={isLoadingProducts}
                    onClick={() => {
                      const q = type === "rosé" ? "rosé" : `${type} wine`;
                      setProductQuery(q);
                      doProductSearch(q);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-all disabled:opacity-50 ${
                      wineTypeFilter === type
                        ? type === "red" ? "border-red-500 bg-red-600 text-white" :
                          type === "white" ? "border-amber-400 bg-amber-100 text-amber-800" :
                          type === "sparkling" ? "border-sky-400 bg-sky-100 text-sky-800" :
                          "border-pink-400 bg-pink-100 text-pink-800"
                        : "border-gray-200 bg-white text-gray-500 hover:border-peach-200"
                    }`}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                ))}
              </div>

              {/* Bottom row: Rating + Sort */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center gap-1">
                  <svg className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  {[0, 3, 3.5, 4, 4.5].map((threshold) => (
                    <button
                      key={threshold}
                      type="button"
                      onClick={() => setMinRating(threshold)}
                      className={`px-2 py-1 text-xs font-semibold rounded-full border transition-all ${
                        minRating === threshold
                          ? "border-amber-400 bg-amber-50 text-amber-800"
                          : "border-gray-200 bg-white text-gray-400 hover:border-amber-300"
                      }`}
                    >
                      {threshold === 0 ? "Any" : `${threshold}+`}
                    </button>
                  ))}
                </div>

                <select
                  id="sortBy"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="text-xs font-medium border border-gray-200 rounded-full px-3 py-1.5 bg-white text-gray-600 focus:ring-2 focus:ring-peach-400 focus:border-peach-400 outline-none cursor-pointer"
                >
                  <option value="relevance">Relevance</option>
                  <option value="score">WineWorth Score</option>
                  <option value="price-low">Price: Low-High</option>
                  <option value="price-high">Price: High-Low</option>
                  <option value="review-low">Reviews: Low-High</option>
                  <option value="review-high">Reviews: High-Low</option>
                </select>

                {/* Favorites filter — same icon and text as bottom nav */}
                <button
                  type="button"
                  onClick={() => setShowFavoritesOnlyOnline((v) => !v)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    showFavoritesOnlyOnline
                      ? "bg-gradient-to-r from-peach-400 to-coral-400 text-white shadow-sm"
                      : "border border-gray-200 bg-white text-gray-600 hover:border-peach-200 hover:text-peach-500"
                  }`}
                  title="Show only favorites"
                >
                  <svg className="w-4 h-4" fill={showFavoritesOnlyOnline ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                  <span className="text-[10px] font-semibold">Favorites</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* ── Scrollable results area (only this section scrolls) ── */}
      <div
        ref={resultsScrollRef}
        className="flex-1 min-h-0 overflow-y-auto pb-24"
      >
      {/* ── Nearby Search Tab ── */}
      {activeTab === "nearby" && (
        <div className="max-w-lg mx-auto px-4 mt-6 pb-24">

          {(() => {
            const nearbyTotalPages = Math.ceil(displayNearbyResults.length / nearbyItemsPerPage);
            const paginatedNearby = displayNearbyResults.slice(
              nearbyPage * nearbyItemsPerPage,
              (nearbyPage + 1) * nearbyItemsPerPage
            );

            return (
              <>
                <ResultsList
                  results={paginatedNearby}
                  totalCount={displayNearbyResults.length}
                  searchedLocation={searchedLocation}
                  isLoading={isLoading}
                  error={error}
                  hasSearched={hasSearched}
                  products={locationProducts}
                  isLoadingProducts={isLoadingProductsForLocations}
                  favoriteLocationIds={favoriteLocations}
                  onToggleFavoriteLocation={toggleFavoriteLocation}
                />

                {/* Nearby Pagination */}
                {nearbyTotalPages > 1 && !isLoading && !error && (
                  <div className="flex items-center justify-center gap-3 mt-5 mb-8">
                    <button
                      type="button"
                      onClick={() => { setNearbyPage((p) => Math.max(0, p - 1)); scrollResultsToTop(); }}
                      disabled={nearbyPage === 0}
                      className="px-4 py-1.5 text-xs font-semibold rounded-full border border-peach-200 text-peach-600 bg-peach-50 hover:bg-peach-100 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-gray-500 font-medium">
                      Page {nearbyPage + 1} of {nearbyTotalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => { setNearbyPage((p) => Math.min(nearbyTotalPages - 1, p + 1)); scrollResultsToTop(); }}
                      disabled={nearbyPage >= nearbyTotalPages - 1}
                      className="px-4 py-1.5 text-xs font-semibold rounded-full border border-peach-200 text-peach-600 bg-peach-50 hover:bg-peach-100 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* ── Online Search Tab ── */}
      {activeTab === "online" && (
        <>
          {selectedProduct ? (
            <ProductDetail
              product={selectedProduct}
              isFavorite={favorites.has(selectedProduct.id)}
              onToggleFavorite={toggleFavorite}
              onBack={() => {
                setSelectedProduct(null);
                scrollResultsToTop();
              }}
            />
          ) : (
          <>
          {/* Product Results */}
          <div className={`mx-auto mt-6 px-4 ${viewMode === "grid" ? "max-w-5xl" : "max-w-2xl"}`}>
            {isLoadingProducts && (
              <div className="text-center py-12">
                <div className="inline-flex flex-col items-center gap-3">
                  <svg
                    className="animate-spin h-8 w-8 text-peach-400"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <p className="text-gray-500 font-medium text-sm">Searching for NA wine products...</p>
                  <p className="text-gray-400 text-xs">Checking WineWorth Catalog, Wine.com, Vivino, Amazon &amp; more</p>
                </div>
              </div>
            )}

            {productError && (
              <div className="text-center">
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 max-w-md mx-auto">
                  <p className="text-red-700 text-sm">{productError}</p>
                </div>
              </div>
            )}

            {!isLoadingProducts && !productError && hasSearchedProducts && products.length === 0 && (
              <div className="text-center">
                <div className="bg-gray-50 rounded-2xl p-6 max-w-md mx-auto">
                  <p className="text-gray-600 text-sm">
                    No non-alcoholic wine products found for &quot;{productQuery}&quot;.
                  </p>
                  <p className="text-gray-400 text-xs mt-2">
                    Try different keywords like &quot;sparkling&quot;, &quot;red&quot;, or a brand name.
                  </p>
                </div>
              </div>
            )}

            {!isLoadingProducts && products.length > 0 && (
              <>
                {/* Results count + View Toggle */}
                <div className="flex items-center justify-center gap-3 mb-4">
                  <p className="text-gray-500 text-sm">
                    Found{" "}
                    <span className="font-bold text-gray-900">
                      {displayProducts.length}
                    </span>{" "}
                    NA wine {displayProducts.length === 1 ? "product" : "products"}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                        viewMode === "list"
                          ? "bg-gradient-to-r from-peach-400 to-coral-400 text-white shadow-sm"
                          : "bg-white text-gray-400 border border-gray-200 hover:border-peach-200 hover:text-peach-500"
                      }`}
                      title="List view"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                        viewMode === "grid"
                          ? "bg-gradient-to-r from-peach-400 to-coral-400 text-white shadow-sm"
                          : "bg-white text-gray-400 border border-gray-200 hover:border-peach-200 hover:text-peach-500"
                      }`}
                      title="Grid view"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M2 3a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H3a1 1 0 01-1-1V3zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V3zM2 13a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H3a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Product List / Grid */}
                {(() => {
                  const totalPages = Math.ceil(displayProducts.length / itemsPerPage);
                  const pageProducts = displayProducts.slice(
                    currentPage * itemsPerPage,
                    (currentPage + 1) * itemsPerPage
                  );

                  return (
                    <>
                      {viewMode === "list" ? (
                        <div className="space-y-3">
                          {pageProducts.map((product) => (
                            <OnlineProductCard
                              key={product.id}
                              product={product}
                              variant="list"
                              isFavorite={favorites.has(product.id)}
                              onToggleFavorite={toggleFavorite}
                              onSelect={(p) => {
                                setSelectedProduct(p);
                                scrollResultsToTop();
                              }}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {pageProducts.map((product) => (
                            <OnlineProductCard
                              key={product.id}
                              product={product}
                              variant="grid"
                              isFavorite={favorites.has(product.id)}
                              onToggleFavorite={toggleFavorite}
                              onSelect={(p) => {
                                setSelectedProduct(p);
                                scrollResultsToTop();
                              }}
                            />
                          ))}
                        </div>
                      )}

                      {/* Pagination */}
                      {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-3 mt-5">
                          <button
                            type="button"
                            onClick={() => { setCurrentPage((p) => Math.max(0, p - 1)); scrollResultsToTop(); }}
                            disabled={currentPage === 0}
                            className="px-4 py-1.5 text-xs font-semibold rounded-full border border-peach-200 text-peach-600 bg-peach-50 hover:bg-peach-100 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Previous
                          </button>
                          <span className="text-sm text-gray-500 font-medium">
                            Page {currentPage + 1} of {totalPages}
                          </span>
                          <button
                            type="button"
                            onClick={() => { setCurrentPage((p) => Math.min(totalPages - 1, p + 1)); scrollResultsToTop(); }}
                            disabled={currentPage >= totalPages - 1}
                            className="px-4 py-1.5 text-xs font-semibold rounded-full border border-peach-200 text-peach-600 bg-peach-50 hover:bg-peach-100 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Next
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </>
            )}

            {!hasSearchedProducts && (
              <div className="text-center text-gray-400 mt-6">
                <p className="text-sm">Search for non-alcoholic wine products from online retailers</p>
                <p className="text-xs mt-2">
                  Data from WineWorth Catalog, Wine.com, Vivino, Amazon, Open Food Facts{process.env.NEXT_PUBLIC_HAS_RAPIDAPI === "true" ? ", and Walmart" : ""}
                </p>
              </div>
            )}
          </div>
          </>
          )}
        </>
      )}
      </div>

      {/* ── Bottom Navigation Bar ── */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-50">
        <div className="max-w-lg mx-auto px-6 flex items-end justify-between h-16 pb-2">
          {/* Home */}
          <button
            onClick={() => {
              setActiveTab("nearby");
              scrollResultsToTop();
            }}
            className={`flex flex-col items-center gap-0.5 transition-colors ${
              activeTab === "nearby" ? "text-peach-400" : "text-gray-400"
            }`}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={activeTab === "nearby" ? 2.5 : 1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span className="text-[10px] font-semibold">Nearby</span>
          </button>

          {/* Search */}
          <button
            onClick={() => {
              setActiveTab("online");
              scrollResultsToTop();
            }}
            className={`flex flex-col items-center gap-0.5 transition-colors ${
              activeTab === "online" ? "text-peach-400" : "text-gray-400"
            }`}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={activeTab === "online" ? 2.5 : 1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="text-[10px] font-semibold">Shop</span>
          </button>

          {/* Center Elevated Button */}
          <button
            onClick={() => scrollResultsToTop()}
            className="relative -top-4 w-14 h-14 rounded-full bg-gradient-to-r from-peach-400 to-coral-400 text-white flex items-center justify-center shadow-lg hover:from-peach-500 hover:to-coral-500 transition-all hover:scale-105 active:scale-95 border-4 border-white"
          >
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>

          {/* Favorites — toggles favorites filter for current tab (same as top heart) */}
          <button
            onClick={() => {
              if (activeTab === "online") setShowFavoritesOnlyOnline((v) => !v);
              else setShowFavoritesOnlyNearby((v) => !v);
            }}
            className={`flex flex-col items-center gap-0.5 transition-colors ${
              (activeTab === "online" && showFavoritesOnlyOnline) || (activeTab === "nearby" && showFavoritesOnlyNearby)
                ? "text-peach-400"
                : "text-gray-400 hover:text-peach-500"
            }`}
          >
            <svg
              className="w-6 h-6"
              fill={(activeTab === "online" && showFavoritesOnlyOnline) || (activeTab === "nearby" && showFavoritesOnlyNearby) ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            <span className="text-[10px] font-semibold">Favorites</span>
          </button>

          {/* Profile */}
          <button className="flex flex-col items-center gap-0.5 text-gray-400 transition-colors hover:text-peach-500">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span className="text-[10px] font-semibold">Profile</span>
          </button>
        </div>
      </nav>
    </main>
  );
}
