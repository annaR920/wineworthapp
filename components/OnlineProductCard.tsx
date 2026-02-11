"use client";

import { useState } from "react";
import { Product } from "@/lib/products";

interface OnlineProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onSelect: (product: Product) => void;
  variant?: "grid" | "list";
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

const WINE_TYPE_STYLES: Record<string, { bg: string; text: string }> = {
  red: { bg: "bg-wine-800", text: "text-white" },
  white: { bg: "bg-amber-100", text: "text-amber-800" },
  sparkling: { bg: "bg-wine-800", text: "text-white" },
  "rosé": { bg: "bg-pink-200", text: "text-pink-800" },
};

function getBestRetailer(product: Product): { name: string; price: number | null; url: string } | null {
  const withPrice = product.retailers
    .filter((r) => r.price !== null)
    .sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
  if (withPrice.length > 0) {
    return { name: withPrice[0].retailerName, price: withPrice[0].price, url: withPrice[0].url };
  }
  if (product.retailers.length > 0) {
    return { name: product.retailers[0].retailerName, price: product.price, url: product.retailers[0].url };
  }
  if (product.sourceUrl) {
    return { name: product.source, price: product.price, url: product.sourceUrl };
  }
  return null;
}

export default function OnlineProductCard({ product, isFavorite, onToggleFavorite, onSelect, variant = "grid" }: OnlineProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const [placeholderError, setPlaceholderError] = useState(false);

  const hasProductImage = product.image && !imgError;
  const displayImage = hasProductImage ? product.image! : getPlaceholderImage(product.wineType, product.name);
  const bestRetailer = getBestRetailer(product);
  const bestPrice = bestRetailer?.price ?? product.price;
  const retailerCount = product.retailers.length;
  const typeStyle = product.wineType ? WINE_TYPE_STYLES[product.wineType] : null;
  const wineTypeLabel = product.wineType
    ? product.wineType.charAt(0).toUpperCase() + product.wineType.slice(1)
    : null;
  const country = product.countryName || null;

  const imgFallback = (
    <div className="w-full h-full flex items-center justify-center bg-gray-50">
      <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    </div>
  );

  const heartButton = (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onToggleFavorite(product.id);
      }}
      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-all shadow-sm"
    >
      <svg
        className={`w-4 h-4 transition-colors ${isFavorite ? "text-red-500 fill-red-500" : "text-gray-400"}`}
        fill={isFavorite ? "currentColor" : "none"}
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
      </svg>
    </button>
  );

  /* ── List Variant ── */
  if (variant === "list") {
    return (
      <div
        className="group bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden cursor-pointer flex"
        onClick={() => onSelect(product)}
      >
        {/* Thumbnail — fixed size so every list card has same image dimensions */}
        <div className="relative w-24 h-24 sm:w-32 sm:h-32 shrink-0 overflow-hidden bg-gray-100">
          {!placeholderError || hasProductImage ? (
            <img
              src={displayImage}
              alt={product.name}
              className={`absolute inset-0 w-full h-full object-cover ${!hasProductImage ? "opacity-80" : ""}`}
              onError={() => {
                if (hasProductImage && !imgError) setImgError(true);
                else if (!placeholderError) setPlaceholderError(true);
              }}
            />
          ) : imgFallback}
          {product.alcoholContent !== null && product.alcoholContent !== undefined && (
            <div className="absolute bottom-1.5 left-1.5 bg-black/70 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded">
              {product.alcoholContent}% ABV
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 p-3 flex flex-col">
          {/* Tags */}
          <div className="flex items-center gap-1.5 mb-1">
            {typeStyle && wineTypeLabel && (
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${typeStyle.bg} ${typeStyle.text}`}>
                {wineTypeLabel}
              </span>
            )}
            {country && (
              <span className="text-[9px] font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                {country}
              </span>
            )}
          </div>

          {/* Name */}
          <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-1 group-hover:text-wine-700 transition-colors">
            {product.name}
          </h3>
          {product.brand && (
            <p className="text-[10px] text-gray-400 uppercase tracking-wide mt-0.5 truncate">
              {product.brand}
            </p>
          )}

          {/* Rating */}
          {product.rating !== null && (
            <div className="flex items-center gap-1 mt-1">
              <svg className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-[11px] font-semibold text-gray-700">{product.rating.toFixed(1)}</span>
              {product.reviewCount !== null && (
                <span className="text-[10px] text-gray-400">
                  ({product.reviewCount.toLocaleString()})
                </span>
              )}
            </div>
          )}

          <div className="flex-1" />

          {/* Price + Retailer row */}
          <div className="flex items-center justify-between mt-1.5">
            {bestPrice !== null ? (
              <div className="flex items-baseline gap-1">
                <span className="text-[9px] text-gray-400 italic">From</span>
                <span className="text-sm font-bold text-gray-900">${bestPrice.toFixed(2)}</span>
                {retailerCount > 0 && (
                  <span className="text-[9px] text-peach-500 font-medium">
                    · {retailerCount} {retailerCount === 1 ? "retailer" : "retailers"}
                  </span>
                )}
              </div>
            ) : <span />}
            {bestRetailer ? (
              <span className="text-[10px] font-semibold text-gray-500 bg-gray-50 border border-gray-200 px-2 py-1 rounded group-hover:bg-peach-50 group-hover:border-peach-200 transition-all">
                Buy at {bestRetailer.name}
              </span>
            ) : (
              <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 px-2 py-1 rounded">
                Unavailable
              </span>
            )}
          </div>
        </div>

        {/* Heart (right side) */}
        <div className="shrink-0 flex flex-col items-center justify-start p-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(product.id);
            }}
            className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-all"
          >
            <svg
              className={`w-4 h-4 transition-colors ${isFavorite ? "text-red-500 fill-red-500" : "text-gray-300 hover:text-gray-400"}`}
              fill={isFavorite ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  /* ── Grid Variant (default) ── */
  return (
    <div
      className="group bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer flex flex-col"
      onClick={() => onSelect(product)}
    >
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
        {!placeholderError || hasProductImage ? (
          <img
            src={displayImage}
            alt={product.name}
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${!hasProductImage ? "opacity-80" : ""}`}
            onError={() => {
              if (hasProductImage && !imgError) setImgError(true);
              else if (!placeholderError) setPlaceholderError(true);
            }}
          />
        ) : imgFallback}

        {/* ABV Badge */}
        {product.alcoholContent !== null && product.alcoholContent !== undefined && (
          <div className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
            {product.alcoholContent}% ABV
          </div>
        )}

        {heartButton}
      </div>

      {/* Body */}
      <div className="p-3 flex flex-col flex-1">
        {/* Tags */}
        <div className="flex items-center gap-1.5 mb-1.5">
          {typeStyle && wineTypeLabel && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${typeStyle.bg} ${typeStyle.text}`}>
              {wineTypeLabel}
            </span>
          )}
          {country && (
            <span className="text-[10px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
              {country}
            </span>
          )}
        </div>

        {/* Name + Brand */}
        <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 group-hover:text-wine-700 transition-colors">
          {product.name}
        </h3>
        {product.brand && (
          <p className="text-[11px] text-gray-400 uppercase tracking-wide mt-0.5 truncate">
            {product.brand}
          </p>
        )}

        {/* Rating */}
        {product.rating !== null && (
          <div className="flex items-center gap-1 mt-1.5">
            <svg className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <span className="text-xs font-semibold text-gray-700">{product.rating.toFixed(1)}</span>
            {product.reviewCount !== null && (
              <span className="text-[10px] text-gray-400">
                {product.reviewCount.toLocaleString()} reviews
              </span>
            )}
          </div>
        )}

        <div className="flex-1 min-h-2" />

        {/* Price */}
        {bestPrice !== null && (
          <div className="mt-2">
            <div className="flex items-baseline gap-1">
              <span className="text-[10px] text-gray-400 italic">From</span>
              <span className="text-base font-bold text-gray-900">${bestPrice.toFixed(2)}</span>
            </div>
            {retailerCount > 0 && (
              <span className="text-[10px] text-peach-500 font-medium">
                {retailerCount} {retailerCount === 1 ? "retailer" : "retailers"}
              </span>
            )}
          </div>
        )}

        {/* Retail link */}
        {bestRetailer ? (
          <div className="mt-2.5 w-full py-2 px-3 rounded-lg bg-gray-50 border border-gray-200 group-hover:bg-peach-50 group-hover:border-peach-200 text-gray-700 text-xs font-semibold text-center transition-all flex items-center justify-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
            </svg>
            Buy at {bestRetailer.name}
          </div>
        ) : (
          <div className="mt-2.5 w-full py-2 px-3 rounded-lg bg-gray-100 text-gray-400 text-xs font-semibold text-center">
            Unavailable
          </div>
        )}
      </div>
    </div>
  );
}
