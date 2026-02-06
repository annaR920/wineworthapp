"use client";

import { useState } from "react";
import { Product, RetailerLink } from "@/lib/products";

interface ProductCardProps {
  product: Product;
  filterWineType?: string | null;
}

// ── White wine placeholder pool (9 visually-verified Unsplash images, free to use) ──
const WHITE_WINE_IMAGES: string[] = [
  "https://images.unsplash.com/photo-1689693138698-a01f82afe2c4?w=480&h=360&fit=crop&auto=format&q=80", // white wine being poured
  "https://images.unsplash.com/photo-1682071308366-1d098905b498?w=480&h=360&fit=crop&auto=format&q=80", // two glasses of white wine
  "https://images.unsplash.com/photo-1635496732393-3a09812cce66?w=480&h=360&fit=crop&auto=format&q=80", // white wine pour close-up
  "https://images.unsplash.com/photo-1709711997689-6374cc06ebba?w=480&h=360&fit=crop&auto=format&q=80", // chardonnay bottle label
  "https://images.unsplash.com/photo-1504279577054-acfeccf8fc52?w=480&h=360&fit=crop&auto=format&q=80", // vineyard golden hour
  "https://images.unsplash.com/photo-1747928052466-6d44b47e7d2f?w=480&h=360&fit=crop&auto=format&q=80", // pinot grigio bottle & glass
  "https://images.unsplash.com/photo-1579094237272-6f4a2bd85eef?w=480&h=360&fit=crop&auto=format&q=80", // pinot grigio with bread
  "https://images.unsplash.com/photo-1747239023112-dbf522cbbad8?w=480&h=360&fit=crop&auto=format&q=80", // pinot grigio delle venezie
  "https://images.unsplash.com/photo-1712063795076-a8bd8f89402d?w=480&h=360&fit=crop&auto=format&q=80", // pinot grigio product shot
];

// ── Single placeholder images for other wine types ──
const WINE_PLACEHOLDER_IMAGES: Record<string, string> = {
  red:       "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=480&h=360&fit=crop&auto=format&q=80",
  "rosé":    "https://images.unsplash.com/photo-1558001373-7b93ee48ffa0?w=480&h=360&fit=crop&auto=format&q=80",
  sparkling: "https://images.unsplash.com/photo-1592483648228-b35146a4330c?w=480&h=360&fit=crop&auto=format&q=80",
  default:   "https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=480&h=360&fit=crop&auto=format&q=80",
};

// Gradient fallback colors per wine type (shown while image loads or if it fails)
const WINE_GRADIENT_CLASSES: Record<string, string> = {
  red:       "from-red-900/30 via-red-800/20 to-red-950/40",
  white:     "from-amber-100/40 via-amber-50/30 to-yellow-100/40",
  "rosé":    "from-pink-200/40 via-rose-100/30 to-pink-300/40",
  sparkling: "from-sky-100/30 via-amber-50/20 to-sky-200/40",
  default:   "from-emerald-900/20 via-green-800/15 to-emerald-950/25",
};

// Simple string hash for stable random image selection per product
function stableHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function getPlaceholderImage(wineType: string | null | undefined, productName?: string): string {
  if (wineType === "white") {
    const idx = stableHash(productName || "wine") % WHITE_WINE_IMAGES.length;
    return WHITE_WINE_IMAGES[idx];
  }
  if (wineType && WINE_PLACEHOLDER_IMAGES[wineType]) {
    return WINE_PLACEHOLDER_IMAGES[wineType];
  }
  return WINE_PLACEHOLDER_IMAGES.default;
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
          className={`w-3.5 h-3.5 ${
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
  let label: string;

  if (score >= 80) {
    bgClass = "from-emerald-500 to-emerald-600";
    label = "Excellent";
  } else if (score >= 60) {
    bgClass = "from-amber-400 to-amber-500";
    label = "Good";
  } else if (score >= 40) {
    bgClass = "from-orange-400 to-orange-500";
    label = "Fair";
  } else {
    bgClass = "from-gray-400 to-gray-500";
    label = "Below Avg";
  }

  return (
    <div className={`bg-gradient-to-br ${bgClass} text-white rounded-lg px-2 py-1.5 text-center shadow-lg min-w-[46px]`}>
      <div className="text-[8px] font-bold uppercase tracking-wider leading-none opacity-90">WW</div>
      <div className="text-base font-bold leading-tight">{score}</div>
      <div className="text-[7px] font-semibold uppercase tracking-wide leading-none opacity-90">{label}</div>
    </div>
  );
}

function RetailerPills({ retailers }: { retailers: RetailerLink[] }) {
  if (retailers.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {retailers.map((r, i) => (
        <a
          key={`${r.retailerName}-${i}`}
          href={r.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-full transition-all ${
            i === 0
              ? "bg-wine-900 text-white hover:bg-wine-800 shadow-sm"
              : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 hover:border-gray-300"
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
  );
}

function StoreLocatorButton({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-wine-50 text-wine-700 border border-wine-200 hover:bg-wine-100 hover:border-wine-300 transition-all"
    >
      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
      Find in Stores
    </a>
  );
}

export default function ProductCard({ product, filterWineType }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const [placeholderError, setPlaceholderError] = useState(false);

  // Use product's own wineType first, then fall back to the active filter for images
  const effectiveWineType = product.wineType || filterWineType || null;

  // Determine the image to show
  const hasProductImage = product.image && !imgError;
  const showPlaceholder = !hasProductImage && !placeholderError;
  const displayImage = hasProductImage
    ? product.image!
    : getPlaceholderImage(effectiveWineType, product.name);
  const gradientBg = getGradientClass(effectiveWineType);

  return (
    <div className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:border-wine-200/60 transition-all duration-300 overflow-hidden flex flex-col h-full">

      {/* ── Image Area ── */}
      <div className={`relative aspect-[4/3] bg-gradient-to-br ${gradientBg} overflow-hidden`}>
        {!placeholderError || hasProductImage ? (
          <img
            src={displayImage}
            alt={product.name}
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
              !hasProductImage ? "opacity-80" : ""
            }`}
            onError={() => {
              if (hasProductImage && !imgError) {
                setImgError(true);
              } else if (!placeholderError) {
                setPlaceholderError(true);
              }
            }}
          />
        ) : (
          /* Final fallback: gradient bg with wine glass SVG */
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center opacity-60">
              <svg className="w-12 h-12 mx-auto text-white/70 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <p className="text-[10px] text-white/50 font-medium">NA Wine</p>
            </div>
          </div>
        )}

        {/* Subtle bottom gradient overlay */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />

        {/* "Stock Photo" indicator for placeholder images */}
        {showPlaceholder && (
          <div className="absolute bottom-2.5 right-2.5">
            <span className="text-[8px] text-white/60 font-medium uppercase tracking-wider bg-black/20 backdrop-blur-sm px-1.5 py-0.5 rounded">
              Stock photo
            </span>
          </div>
        )}

        {/* Top-left badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
          <span className="inline-flex items-center gap-1 bg-wine-900/90 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            NA Wine
          </span>
          {product.wineType && (
            <span className={`inline-flex items-center text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm ${
              product.wineType === "red" ? "bg-red-600/90 text-white" :
              product.wineType === "white" ? "bg-amber-100/90 text-amber-800" :
              product.wineType === "rosé" ? "bg-pink-200/90 text-pink-800" :
              product.wineType === "sparkling" ? "bg-sky-100/90 text-sky-800" :
              "bg-gray-100/90 text-gray-700"
            }`}>
              {product.wineType}
            </span>
          )}
        </div>

        {/* Top-right quality score */}
        {product.qualityScore !== null && (
          <div className="absolute top-2.5 right-2.5">
            <QualityScoreBadge score={product.qualityScore} />
          </div>
        )}

        {/* Bottom-left price tag on image */}
        {product.price !== null && (
          <div className="absolute bottom-2.5 left-2.5">
            <span className="bg-white/95 backdrop-blur-sm text-gray-900 text-lg font-bold px-2.5 py-1 rounded-lg shadow-sm">
              ${product.price.toFixed(2)}
            </span>
          </div>
        )}
      </div>

      {/* ── Content Area ── */}
      <div className="flex-1 p-4 flex flex-col">
        {/* Brand & Source */}
        <div className="flex items-center justify-between gap-2 mb-1">
          {product.brand ? (
            <p className="text-[11px] font-semibold text-wine-600 uppercase tracking-wider truncate">
              {product.brand}
            </p>
          ) : <span />}
          <span className="text-[9px] text-gray-400 uppercase tracking-wide font-medium shrink-0 bg-gray-50 px-1.5 py-0.5 rounded">
            {product.source}
          </span>
        </div>

        {/* Name */}
        <h3 className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2 group-hover:text-wine-800 transition-colors mb-1.5">
          {product.name}
        </h3>

        {/* Description */}
        {product.description && (
          <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 mb-2">
            {product.description}
          </p>
        )}

        {/* Rating & Reviews */}
        {product.rating !== null && (
          <div className="flex items-center gap-1.5 mb-2">
            <StarRating rating={product.rating} />
            <span className="text-xs font-semibold text-gray-700">
              {product.rating.toFixed(1)}
            </span>
            {product.reviewCount !== null && (
              <span className="text-[11px] text-gray-400">
                ({product.reviewCount.toLocaleString()})
              </span>
            )}
          </div>
        )}

        {/* Alcohol Content & Stock */}
        <div className="flex items-center gap-2 mb-2">
          {product.alcoholContent !== null && (
            <span className="text-[10px] text-gray-400 font-medium">
              {product.alcoholContent}% ABV
            </span>
          )}
          {product.inStock !== null && (
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                product.inStock
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-red-50 text-red-600 border border-red-200"
              }`}
            >
              <span className={`w-1 h-1 rounded-full ${product.inStock ? "bg-emerald-500" : "bg-red-500"}`} />
              {product.inStock ? "In Stock" : "Out of Stock"}
            </span>
          )}
        </div>

        {/* Spacer pushes actions to bottom */}
        <div className="flex-1" />

        {/* ── Actions Area ── */}
        <div className="pt-3 mt-auto border-t border-gray-100 space-y-2">
          {/* Price (fallback for no-price products) */}
          {product.price === null && (
            <p className="text-xs text-gray-400 italic">Price not available</p>
          )}

          {/* Retailer Pills */}
          {product.retailers.length > 0 && (
            <RetailerPills retailers={product.retailers} />
          )}

          {/* Store Locator */}
          {product.storeLocatorUrl && (
            <StoreLocatorButton url={product.storeLocatorUrl} />
          )}

          {/* Fallback View button for products with no retailers */}
          {product.retailers.length === 0 && product.sourceUrl && (
            <a
              href={product.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-wine-900 hover:bg-wine-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors shadow-sm"
            >
              View Product
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
