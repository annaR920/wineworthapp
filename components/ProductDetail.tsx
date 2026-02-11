"use client";

import { useState } from "react";
import { Product, RetailerLink } from "@/lib/products";

interface ProductDetailProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onBack: () => void;
}

const LOCAL_WINE_IMAGES: Record<string, string[]> = {
  red: ["/img/wines/red-wine-1.jpg", "/img/wines/red-wine-2.jpg", "/img/wines/red-wine-3.jpg", "/img/wines/red-wine-4.jpg"],
  white: ["/img/wines/white-wine-1.jpg", "/img/wines/white-wine-2.jpg", "/img/wines/white-wine-3.jpg", "/img/wines/white-wine-4.jpg"],
  "rosé": ["/img/wines/rose-wine-1.jpg", "/img/wines/rose-wine-2.jpg", "/img/wines/rose-wine-3.jpg", "/img/wines/rose-wine-4.jpg"],
  sparkling: ["/img/wines/sparkling-wine-1.jpg", "/img/wines/red-wine-1.jpg", "/img/wines/white-wine-1.jpg", "/img/wines/rose-wine-1.jpg"],
  default: ["/img/wines/default-wine.jpg", "/img/wines/red-wine-2.jpg", "/img/wines/white-wine-2.jpg", "/img/wines/rose-wine-2.jpg"],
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
  return pool[(stableHash(productName || "wine") + stableHash(type)) % pool.length];
}

function StarRating({ rating }: { rating: number }) {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;

  return (
    <div className="flex items-center">
      {[...Array(5)].map((_, i) => (
        <svg
          key={i}
          className={`w-4 h-4 ${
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

function extractTastingNotes(description: string | null): string | null {
  if (!description) return null;
  const lower = description.toLowerCase();
  const flavors = [
    "citrus", "apple", "cherry", "berry", "vanilla", "oak", "plum", "peach",
    "strawberry", "mineral", "floral", "tropical", "honey", "lemon", "pear",
    "melon", "spice", "chocolate", "raspberry", "blackcurrant", "lime",
    "watermelon", "hibiscus", "apricot", "grapefruit", "fig",
    "cinnamon", "nutmeg", "cream", "butter", "toast", "smoke",
    "pepper", "mocha", "caramel", "almond",
  ];
  const found = flavors.filter((f) => lower.includes(f));
  if (found.length >= 2) {
    return found.map((f) => f.charAt(0).toUpperCase() + f.slice(1)).join(", ");
  }
  return null;
}

export default function ProductDetail({ product, isFavorite, onToggleFavorite, onBack }: ProductDetailProps) {
  const [imgError, setImgError] = useState(false);
  const [placeholderError, setPlaceholderError] = useState(false);

  const hasProductImage = product.image && !imgError;
  const displayImage = hasProductImage ? product.image! : getPlaceholderImage(product.wineType, product.name);
  const wineTypeLabel = product.wineType
    ? product.wineType.charAt(0).toUpperCase() + product.wineType.slice(1)
    : null;
  const country = product.countryName || null;
  const tastingNotes = extractTastingNotes(product.description);

  // Sort retailers by price ascending
  const sortedRetailers = [...product.retailers].sort((a, b) => {
    if (a.price === null && b.price === null) return 0;
    if (a.price === null) return 1;
    if (b.price === null) return -1;
    return a.price - b.price;
  });

  // Build subtitle parts
  const subtitleParts: string[] = [];
  if (wineTypeLabel) subtitleParts.push(wineTypeLabel);
  if (country) subtitleParts.push(country);
  if (product.alcoholContent !== null && product.alcoholContent !== undefined) {
    subtitleParts.push(`${product.alcoholContent}% ABV`);
  }

  // Primary buy URL
  const primaryUrl = sortedRetailers.length > 0
    ? sortedRetailers[0].url
    : product.sourceUrl;

  return (
    <div className="max-w-4xl mx-auto px-4 pb-8">
      {/* Back link */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors mb-4 group"
      >
        <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to search
      </button>

      {/* Main Card */}
      <div className="bg-white rounded-2xl shadow-md overflow-hidden">
        {/* Hero: Image + Info */}
        <div className="md:flex">
          {/* Image */}
          <div className="md:w-1/2 aspect-square md:aspect-auto md:min-h-[400px] bg-gray-100 relative overflow-hidden">
            {!placeholderError || hasProductImage ? (
              <img
                src={displayImage}
                alt={product.name}
                className={`w-full h-full object-cover ${!hasProductImage ? "opacity-80" : ""}`}
                onError={() => {
                  if (hasProductImage && !imgError) setImgError(true);
                  else if (!placeholderError) setPlaceholderError(true);
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <svg className="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-6 md:w-1/2 flex flex-col">
            <h1 className="text-xl md:text-2xl font-bold text-gray-900 leading-tight">
              {product.name}
            </h1>

            {subtitleParts.length > 0 && (
              <p className="text-sm text-gray-500 mt-1.5">
                {subtitleParts.join(" | ")}
              </p>
            )}

            {/* Rating */}
            {product.rating !== null && (
              <div className="flex items-center gap-2 mt-3">
                <StarRating rating={product.rating} />
                <span className="text-sm font-medium text-gray-700">
                  {product.rating.toFixed(1)}
                </span>
                {product.reviewCount !== null && (
                  <span className="text-sm text-gray-400">
                    {product.reviewCount.toLocaleString()} reviews
                  </span>
                )}
              </div>
            )}

            {/* Price */}
            {product.price !== null && (
              <p className="text-2xl font-bold text-gray-900 mt-4">
                ${product.price.toFixed(2)}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 mt-5">
              {/* Favorite */}
              <button
                onClick={() => onToggleFavorite(product.id)}
                className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all ${
                  isFavorite
                    ? "border-red-300 bg-red-50 text-red-500"
                    : "border-gray-200 bg-white text-gray-400 hover:border-red-200 hover:text-red-400"
                }`}
              >
                <svg
                  className="w-5 h-5"
                  fill={isFavorite ? "currentColor" : "none"}
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </button>

              {/* Primary CTA */}
              {primaryUrl && (
                <a
                  href={primaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 px-6 bg-wine-900 hover:bg-wine-800 text-white text-sm font-semibold rounded-lg text-center transition-colors"
                >
                  Explore More Options
                </a>
              )}
            </div>

            {/* Stock Status */}
            {product.inStock !== null && (
              <div className="mt-3 flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${product.inStock ? "bg-emerald-500" : "bg-red-500"}`} />
                <span className={`text-xs font-medium ${product.inStock ? "text-emerald-700" : "text-red-600"}`}>
                  {product.inStock ? "In Stock" : "Out of Stock"}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* About this wine */}
        {product.description && (
          <div className="px-6 py-5 border-t border-gray-100">
            <h2 className="text-base font-bold text-gray-900 mb-2">About this wine</h2>
            <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>
          </div>
        )}

        {/* Tasting Notes */}
        {tastingNotes && (
          <div className="px-6 py-5 border-t border-gray-100">
            <h2 className="text-base font-bold text-gray-900 mb-2">Tasting Notes</h2>
            <p className="text-sm text-gray-600">{tastingNotes}</p>
          </div>
        )}

        {/* Compare Prices */}
        {sortedRetailers.length > 0 && (
          <div className="px-6 py-5 border-t border-gray-100">
            <h2 className="text-base font-bold text-gray-900 mb-3">Compare Prices</h2>
            <div className="divide-y divide-gray-100 rounded-lg border border-gray-100 overflow-hidden">
              {sortedRetailers.map((r: RetailerLink, i: number) => (
                <div
                  key={`${r.retailerName}-${i}`}
                  className="flex items-center justify-between px-4 py-3 bg-white hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {r.retailerName}
                    </p>
                    {product.inStock !== null && (
                      <p className={`text-xs ${product.inStock ? "text-emerald-600" : "text-red-500"}`}>
                        {product.inStock ? "In Stock" : "Out of Stock"}
                      </p>
                    )}
                  </div>
                  <div className="text-right mx-4">
                    {r.price !== null ? (
                      <span className="text-sm font-bold text-gray-900">${r.price.toFixed(2)}</span>
                    ) : (
                      <span className="text-xs text-gray-400">Check price</span>
                    )}
                  </div>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-1.5 bg-wine-900 hover:bg-wine-800 text-white text-xs font-semibold rounded transition-colors whitespace-nowrap"
                  >
                    Buy
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
