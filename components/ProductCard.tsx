"use client";

import { useState } from "react";
import { Product, RetailerLink } from "@/lib/products";

interface ProductCardProps {
  product: Product;
  filterWineType?: string | null;
  variant?: "list" | "grid";
}

// ── Local wine image pools (from public/img/wines/) ──
const LOCAL_WINE_IMAGES: Record<string, string[]> = {
  red: [
    "/img/wines/red-wine-1.jpg",
    "/img/wines/red-wine-2.jpg",
    "/img/wines/red-wine-3.jpg",
    "/img/wines/red-wine-4.jpg",
  ],
  white: [
    "/img/wines/white-wine-1.jpg",
    "/img/wines/white-wine-2.jpg",
    "/img/wines/white-wine-3.jpg",
    "/img/wines/white-wine-4.jpg",
  ],
  "rosé": [
    "/img/wines/rose-wine-1.jpg",
    "/img/wines/rose-wine-2.jpg",
    "/img/wines/rose-wine-3.jpg",
    "/img/wines/rose-wine-4.jpg",
  ],
  sparkling: [
    "/img/wines/sparkling-wine-1.jpg",
    "/img/wines/red-wine-1.jpg",
    "/img/wines/white-wine-1.jpg",
    "/img/wines/rose-wine-1.jpg",
  ],
  default: [
    "/img/wines/default-wine.jpg",
    "/img/wines/red-wine-2.jpg",
    "/img/wines/white-wine-2.jpg",
    "/img/wines/rose-wine-2.jpg",
  ],
};

const WINE_GRADIENT_CLASSES: Record<string, string> = {
  red:       "from-red-900/30 via-red-800/20 to-red-950/40",
  white:     "from-amber-100/40 via-amber-50/30 to-yellow-100/40",
  "rosé":    "from-pink-200/40 via-rose-100/30 to-pink-300/40",
  sparkling: "from-sky-100/30 via-amber-50/20 to-sky-200/40",
  default:   "from-peach-100/30 via-peach-50/20 to-peach-200/40",
};

function stableHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function getPlaceholderImage(wineType: string | null | undefined, productName?: string): string {
  const type = wineType && LOCAL_WINE_IMAGES[wineType] ? wineType : "default";
  const pool = LOCAL_WINE_IMAGES[type];
  // Use name hash + type hash to pick index, avoiding adjacent products getting same image
  const nameHash = stableHash(productName || "wine");
  const typeHash = stableHash(type);
  const idx = (nameHash + typeHash) % pool.length;
  return pool[idx];
}

function getGradientClass(wineType: string | null | undefined): string {
  if (wineType && WINE_GRADIENT_CLASSES[wineType]) {
    return WINE_GRADIENT_CLASSES[wineType];
  }
  return WINE_GRADIENT_CLASSES.default;
}

function StarRating({ rating }: { rating: number }) {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;

  return (
    <div className="flex items-center">
      {[...Array(5)].map((_, i) => (
        <svg
          key={i}
          className={`w-3 h-3 ${
            i < fullStars
              ? "text-amber-400"
              : i === fullStars && hasHalfStar
              ? "text-amber-400 opacity-50"
              : "text-gray-200"
          }`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

function QualityScoreBadge({ score }: { score: number }) {
  let bgClass: string;

  if (score >= 80) {
    bgClass = "from-emerald-500 to-emerald-600";
  } else if (score >= 60) {
    bgClass = "from-amber-400 to-amber-500";
  } else if (score >= 40) {
    bgClass = "from-orange-400 to-orange-500";
  } else {
    bgClass = "from-gray-400 to-gray-500";
  }

  return (
    <div className={`bg-gradient-to-br ${bgClass} text-white rounded-full w-8 h-8 flex items-center justify-center shadow-sm`}>
      <span className="text-xs font-bold">{score}</span>
    </div>
  );
}

function getActionUrl(product: Product): string | null {
  if (product.retailers.length > 0) {
    return product.retailers[0].url;
  }
  if (product.sourceUrl) return product.sourceUrl;
  if (product.storeLocatorUrl) return product.storeLocatorUrl;
  return null;
}

function getActionLabel(product: Product): string {
  if (product.retailers.length > 0) {
    return product.retailers[0].retailerName;
  }
  if (product.storeLocatorUrl) return "Find in Stores";
  return "View";
}

export default function ProductCard({ product, filterWineType, variant = "list" }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const [placeholderError, setPlaceholderError] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const effectiveWineType = product.wineType || filterWineType || null;

  const hasProductImage = product.image && !imgError;
  const showPlaceholder = !hasProductImage && !placeholderError;
  const displayImage = hasProductImage
    ? product.image!
    : getPlaceholderImage(effectiveWineType, product.name);
  const gradientBg = getGradientClass(effectiveWineType);

  const actionUrl = getActionUrl(product);
  const actionLabel = getActionLabel(product);

  /* ── Grid (Tile) Variant ── */
  if (variant === "grid") {
    return (
      <div className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col">
        {/* Image */}
        <div className={`relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br ${gradientBg}`}>
          {!placeholderError || hasProductImage ? (
            <img
              src={displayImage}
              alt={product.name}
              className={`w-full h-full object-cover ${!hasProductImage ? "opacity-80" : ""}`}
              onError={() => {
                if (hasProductImage && !imgError) {
                  setImgError(true);
                } else if (!placeholderError) {
                  setPlaceholderError(true);
                }
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className="w-10 h-10 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
          )}
          {/* Wine type indicator dot */}
          {product.wineType && (
            <div className={`absolute bottom-2 right-2 w-5 h-5 rounded-full border-2 border-white ${
              product.wineType === "red" ? "bg-red-600" :
              product.wineType === "white" ? "bg-amber-300" :
              product.wineType === "rosé" ? "bg-pink-400" :
              product.wineType === "sparkling" ? "bg-sky-400" :
              "bg-gray-400"
            }`} />
          )}
        </div>

        {/* Body */}
        <div className="p-3 flex flex-col flex-1">
          <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 group-hover:text-peach-500 transition-colors">
            {product.name}
          </h3>
          {product.brand && (
            <p className="text-[10px] font-semibold text-peach-500 uppercase tracking-wider mt-0.5 truncate">
              {product.brand}
            </p>
          )}
          <div className="flex items-center gap-2 mt-1.5">
            {product.rating !== null && (
              <div className="flex items-center gap-0.5">
                <StarRating rating={product.rating} />
                <span className="text-[10px] font-semibold text-gray-500">
                  {product.rating.toFixed(1)}
                </span>
              </div>
            )}
          </div>
          {product.price !== null && (
            <p className="text-sm font-bold text-gray-900 mt-1.5">
              ${product.price.toFixed(2)}
            </p>
          )}
          {/* Description snippet */}
          {product.description && (
            <p className="text-[9px] text-gray-400 leading-snug mt-0.5 line-clamp-1">
              {product.description}
            </p>
          )}
          {/* Location */}
          {(product.city || product.state || product.countryName) && (
            <span className="inline-flex items-center gap-0.5 text-[8px] text-gray-400 mt-0.5">
              <svg className="w-2 h-2 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              </svg>
              {[
                product.city,
                product.countryName === "United States" ? product.state : null,
                product.countryName,
              ].filter(Boolean).join(", ")}
            </span>
          )}
          {/* Stores */}
          {product.stores && product.stores.length > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[8px] text-peach-500 font-medium mt-0.5">
              <svg className="w-2 h-2 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4" />
              </svg>
              {product.stores.slice(0, 2).join(", ")}
            </span>
          )}

          {/* Spacer to push button to bottom */}
          <div className="flex-1 min-h-2" />

          {/* Buy Button */}
          {actionUrl ? (
            <a
              href={actionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 w-full py-2 px-3 rounded-full bg-gradient-to-r from-peach-400 to-coral-400 text-white text-xs font-semibold text-center hover:from-peach-500 hover:to-coral-500 transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
              </svg>
              Buy
            </a>
          ) : (
            <div className="mt-2 w-full py-2 px-3 rounded-full bg-gray-200 text-gray-400 text-xs font-semibold text-center flex items-center justify-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
              </svg>
              Unavailable
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ── List Variant (default — unchanged) ── */
  return (
    <div className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
      {/* ── Horizontal Card Layout ── */}
      <div className="p-3 flex items-center gap-3">
        {/* Left: Circular Product Image */}
        <div className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden shrink-0 bg-gradient-to-br ${gradientBg} shadow-sm`}>
          {!placeholderError || hasProductImage ? (
            <img
              src={displayImage}
              alt={product.name}
              className={`w-full h-full object-cover ${!hasProductImage ? "opacity-80" : ""}`}
              onError={() => {
                if (hasProductImage && !imgError) {
                  setImgError(true);
                } else if (!placeholderError) {
                  setPlaceholderError(true);
                }
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <svg className="w-6 h-6 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
          )}
          {/* Wine type indicator dot */}
          {product.wineType && (
            <div className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border-2 border-white ${
              product.wineType === "red" ? "bg-red-600" :
              product.wineType === "white" ? "bg-amber-300" :
              product.wineType === "rosé" ? "bg-pink-400" :
              product.wineType === "sparkling" ? "bg-sky-400" :
              "bg-gray-400"
            }`} />
          )}
        </div>

        {/* Center: Name, Brand, Price */}
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-1 group-hover:text-peach-500 transition-colors">
            {product.name}
          </h3>
          {product.brand && (
            <p className="text-[10px] font-semibold text-peach-500 uppercase tracking-wider mt-0.5 truncate">
              {product.brand}
            </p>
          )}
          <div className="flex items-center gap-2 mt-1">
            {product.price !== null && (
              <span className="text-sm font-bold text-gray-900">
                ${product.price.toFixed(2)}
              </span>
            )}
            {product.rating !== null && (
              <div className="flex items-center gap-0.5">
                <StarRating rating={product.rating} />
                <span className="text-[10px] font-semibold text-gray-500">
                  {product.rating.toFixed(1)}
                </span>
              </div>
            )}
          </div>
          {/* Description snippet */}
          {product.description && (
            <p className="text-[10px] text-gray-400 leading-snug mt-0.5 line-clamp-1">
              {product.description}
            </p>
          )}
          {/* Location & Stores */}
          <div className="flex flex-wrap items-center gap-1 mt-0.5">
            {(product.city || product.state || product.countryName) && (
              <span className="inline-flex items-center gap-0.5 text-[9px] text-gray-400">
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                {[
                  product.city,
                  product.countryName === "United States" ? product.state : null,
                  product.countryName,
                ].filter(Boolean).join(", ")}
              </span>
            )}
            {product.stores && product.stores.length > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[9px] text-peach-500 font-medium">
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4" />
                </svg>
                {product.stores.slice(0, 3).join(", ")}
              </span>
            )}
          </div>
        </div>

        {/* Right: Dual Action Buttons (teal info + sage cart) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Info / Expand Button — teal (secondary) */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all shadow-sm ${
              isExpanded
                ? "bg-peach-100 text-peach-700 border border-peach-300"
                : "bg-peach-50 text-peach-600 border border-peach-200 hover:bg-peach-100"
            }`}
            title="View details"
          >
            <svg className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Buy / View Action Button — sage green (primary action) */}
          {actionUrl ? (
            <a
              href={actionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-r from-peach-400 to-coral-400 text-white flex items-center justify-center hover:from-peach-500 hover:to-coral-500 transition-all shadow-sm hover:shadow-md"
              title={actionLabel}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
              </svg>
            </a>
          ) : (
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-200 text-gray-400 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Quality Score badge — inline below card when high */}
      {product.qualityScore !== null && product.qualityScore >= 60 && !isExpanded && (
        <div className="px-3 pb-2 flex items-center gap-1.5">
          <QualityScoreBadge score={product.qualityScore} />
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">
            WineWorth Score
          </span>
        </div>
      )}

      {/* ── Expandable Detail Section ── */}
      {isExpanded && (
        <div className="border-t border-gray-100 bg-gray-50/50 p-4 space-y-3">
          {/* Description */}
          {product.description && (
            <p className="text-xs text-gray-500 leading-relaxed">
              {product.description}
            </p>
          )}

          {/* Details Row */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Wine Type Badge */}
            {product.wineType && (
              <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                product.wineType === "red" ? "bg-red-600/90 text-white" :
                product.wineType === "white" ? "bg-amber-100/90 text-amber-800" :
                product.wineType === "rosé" ? "bg-pink-200/90 text-pink-800" :
                product.wineType === "sparkling" ? "bg-sky-100/90 text-sky-800" :
                "bg-gray-100/90 text-gray-700"
              }`}>
                {product.wineType}
              </span>
            )}

            {/* NA Wine Badge */}
            <span className="inline-flex items-center gap-0.5 bg-peach-400/90 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
              NA Wine
            </span>

            {/* Alcohol Content */}
            {product.alcoholContent !== null && (
              <span className="text-[10px] text-gray-400 font-medium">
                {product.alcoholContent}% ABV
              </span>
            )}

            {/* Stock Status */}
            {product.inStock !== null && (
              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                product.inStock
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-red-50 text-red-600 border border-red-200"
              }`}>
                <span className={`w-1 h-1 rounded-full ${product.inStock ? "bg-emerald-500" : "bg-red-500"}`} />
                {product.inStock ? "In Stock" : "Out of Stock"}
              </span>
            )}

            {/* Source */}
            <span className="text-[9px] text-gray-400 uppercase tracking-wide font-medium bg-gray-100 px-1.5 py-0.5 rounded ml-auto">
              {product.source}
            </span>
          </div>

          {/* Location Detail */}
          {(product.city || product.state || product.countryName) && (
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="text-xs text-gray-500">
                {[
                  product.city,
                  product.countryName === "United States" ? product.state : null,
                  product.countryName,
                ].filter(Boolean).join(", ")}
              </span>
            </div>
          )}

          {/* Available Stores */}
          {product.stores && product.stores.length > 0 && (
            <div className="flex items-start gap-1.5">
              <svg className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <div className="flex flex-wrap gap-1">
                {product.stores.map((store, i) => (
                  <span key={`${store}-${i}`} className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-peach-50 text-peach-600 border border-peach-200">
                    {store}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Quality Score */}
          {product.qualityScore !== null && (
            <div className="flex items-center gap-2">
              <QualityScoreBadge score={product.qualityScore} />
              <div>
                <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">WineWorth Score</div>
                <div className="text-xs text-gray-400">
                  {product.qualityScore >= 80 ? "Excellent" : product.qualityScore >= 60 ? "Good" : product.qualityScore >= 40 ? "Fair" : "Below Avg"}
                </div>
              </div>
            </div>
          )}

          {/* Retailer Links */}
          {product.retailers.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {product.retailers.map((r: RetailerLink, i: number) => (
                <a
                  key={`${r.retailerName}-${i}`}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full transition-all ${
                    i === 0
                      ? "bg-gradient-to-r from-peach-400 to-coral-400 text-white hover:from-peach-500 hover:to-coral-500 shadow-sm"
                      : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                  }`}
                >
                  {r.retailerName}
                  {r.price !== null && (
                    <span className={i === 0 ? "opacity-80" : "text-gray-400"}>
                      ${r.price.toFixed(2)}
                    </span>
                  )}
                  <svg className="w-2.5 h-2.5 shrink-0 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              ))}
            </div>
          )}

          {/* Store Locator */}
          {product.storeLocatorUrl && (
            <a
              href={product.storeLocatorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium px-3 py-1.5 rounded-full bg-peach-50 text-peach-600 border border-peach-200 hover:bg-peach-100 hover:border-peach-300 transition-all"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Find in Stores
            </a>
          )}

          {/* Fallback view link */}
          {product.retailers.length === 0 && product.sourceUrl && (
            <a
              href={product.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-gradient-to-r from-peach-400 to-coral-400 hover:from-peach-500 hover:to-coral-500 text-white text-xs font-semibold px-3.5 py-2 rounded-full transition-all shadow-sm"
            >
              View Product
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          )}
        </div>
      )}
    </div>
  );
}
