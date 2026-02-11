"use client";

import { useState } from "react";
import { LocationResult } from "@/types";
import { Product } from "@/lib/products";
import ProductCard from "./ProductCard";

interface ResultCardProps {
  result: LocationResult;
  products?: Product[];
  isLoadingProducts?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (locationId: string) => void;
}

const locationTypeConfig: Record<string, { icon: string; color: string; bg: string }> = {
  "Wine Shop":        { icon: "\u{1F377}", color: "text-purple-700",  bg: "bg-purple-100" },
  "Liquor Store":     { icon: "\u{1F3EA}", color: "text-blue-700",    bg: "bg-blue-100" },
  "Beverage Store":   { icon: "\u{1F964}", color: "text-cyan-700",    bg: "bg-cyan-100" },
  Supermarket:        { icon: "\u{1F6D2}", color: "text-green-700",   bg: "bg-green-100" },
  "Convenience Store":{ icon: "\u{1F3EC}", color: "text-teal-700",    bg: "bg-teal-100" },
  "Department Store": { icon: "\u{1F3EC}", color: "text-indigo-700",  bg: "bg-indigo-100" },
  Warehouse:          { icon: "\u{1F3ED}", color: "text-slate-700",   bg: "bg-slate-100" },
  "General Store":    { icon: "\u{1F3EA}", color: "text-stone-700",   bg: "bg-stone-100" },
  Market:             { icon: "\u{1F9FA}", color: "text-lime-700",    bg: "bg-lime-100" },
  Bar:                { icon: "\u{1F378}", color: "text-amber-700",   bg: "bg-amber-100" },
  Pub:                { icon: "\u{1F37A}", color: "text-yellow-700",  bg: "bg-yellow-100" },
  Restaurant:         { icon: "\u{1F37D}\u{FE0F}", color: "text-rose-700",    bg: "bg-rose-100" },
  Cafe:               { icon: "\u{2615}", color: "text-orange-700",  bg: "bg-orange-100" },
  Store:              { icon: "\u{1F3EA}", color: "text-gray-700",    bg: "bg-gray-100" },
  store:              { icon: "\u{1F3EA}", color: "text-gray-700",    bg: "bg-gray-100" },
  bar:                { icon: "\u{1F377}", color: "text-amber-700",   bg: "bg-amber-100" },
  restaurant:         { icon: "\u{1F37D}\u{FE0F}", color: "text-rose-700",    bg: "bg-rose-100" },
};

export default function ResultCard({
  result,
  products = [],
  isLoadingProducts = false,
  isFavorite = false,
  onToggleFavorite,
}: ResultCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const typeConfig = result.locationType
    ? locationTypeConfig[result.locationType] || { icon: "\u{1F4CD}", color: "text-gray-700", bg: "bg-gray-100" }
    : { icon: "\u{1F4CD}", color: "text-gray-700", bg: "bg-gray-100" };

  const typeLabel = result.locationType || "Location";

  const locationParts: string[] = [];
  if (result.address) locationParts.push(result.address);
  if (result.city) locationParts.push(result.city);
  if (result.country) locationParts.push(result.country);
  const locationString = locationParts.join(", ") || "Location not specified";

  const hasProducts = products.length > 0;
  const showProductSection = hasProducts || isLoadingProducts;

  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `${result.name} ${locationString}`
  )}`;

  return (
    <div className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
      {/* -- Horizontal Card Layout -- */}
      <div className="p-3 sm:p-4 flex items-center gap-3">
        {/* Left: Circular Type Icon */}
        <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-xl sm:text-2xl shrink-0 ${typeConfig.bg} shadow-sm`}>
          {typeConfig.icon}
        </div>

        {/* Center: Info */}
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-gray-900 text-sm leading-tight truncate group-hover:text-peach-500 transition-colors">
            {result.name}
          </h3>
          <p className="text-xs text-gray-400 truncate mt-0.5">
            {locationString}
          </p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full ${typeConfig.bg} ${typeConfig.color}`}>
              {typeLabel}
            </span>
            {result.hasNaWine && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                NA Wine
              </span>
            )}
          </div>
        </div>

        {/* Right: Distance + Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Distance Pill */}
          <div className="bg-peach-50 text-peach-700 rounded-full px-2.5 py-1.5 text-center min-w-[3rem]">
            <div className="text-sm font-bold leading-none">{result.distance}</div>
            <div className="text-[8px] font-semibold uppercase tracking-wide opacity-70">mi</div>
          </div>

          {/* Favorite — same icon as bottom nav Favorites */}
          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(String(result.id));
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all border border-gray-200 bg-white hover:border-peach-200 hover:bg-peach-50"
              title={isFavorite ? "Remove from favorites" : "Add to favorites"}
            >
              <svg
                className={`w-4 h-4 transition-colors ${isFavorite ? "text-red-500 fill-red-500" : "text-gray-400"}`}
                fill={isFavorite ? "currentColor" : "none"}
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </button>
          )}

          {/* Search Action Pill -- peach-coral gradient */}
          <a
            href={searchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-r from-peach-400 to-coral-400 text-white flex items-center justify-center hover:from-peach-500 hover:to-coral-500 transition-all shadow-sm hover:shadow-md"
            title="Search on Google"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>

      {/* -- Expandable Product Section -- */}
      {showProductSection && (
        <div className="border-t border-gray-100">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-left bg-gradient-to-r from-peach-50/80 to-transparent hover:from-peach-100/80 transition-colors"
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold text-peach-700">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              {isLoadingProducts
                ? "Loading wines..."
                : `${products.length} NA wine${products.length !== 1 ? "s" : ""} you might find here`}
            </span>
            <svg
              className={`w-4 h-4 text-peach-500 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isExpanded && (
            <div className="px-4 pb-4 space-y-2 bg-gray-50/50">
              {isLoadingProducts ? (
                <div className="flex items-center justify-center gap-3 py-6 text-gray-500">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span className="text-sm">Loading wine details...</span>
                </div>
              ) : (
                products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
