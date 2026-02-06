"use client";

import { useState } from "react";
import { LocationResult } from "@/types";
import { Product } from "@/lib/products";
import ProductCard from "./ProductCard";

interface ResultCardProps {
  result: LocationResult;
  products?: Product[];
  isLoadingProducts?: boolean;
}

const locationTypeConfig: Record<string, { icon: string; color: string }> = {
  "Wine Shop": { icon: "🍷", color: "bg-purple-100 text-purple-700" },
  "Liquor Store": { icon: "🏪", color: "bg-blue-100 text-blue-700" },
  "Beverage Store": { icon: "🥤", color: "bg-cyan-100 text-cyan-700" },
  Supermarket: { icon: "🛒", color: "bg-green-100 text-green-700" },
  "Convenience Store": { icon: "🏬", color: "bg-teal-100 text-teal-700" },
  "Department Store": { icon: "🏬", color: "bg-indigo-100 text-indigo-700" },
  Warehouse: { icon: "🏭", color: "bg-slate-100 text-slate-700" },
  "General Store": { icon: "🏪", color: "bg-stone-100 text-stone-700" },
  Market: { icon: "🧺", color: "bg-lime-100 text-lime-700" },
  Bar: { icon: "🍸", color: "bg-amber-100 text-amber-700" },
  Pub: { icon: "🍺", color: "bg-yellow-100 text-yellow-700" },
  Restaurant: { icon: "🍽️", color: "bg-rose-100 text-rose-700" },
  Cafe: { icon: "☕", color: "bg-orange-100 text-orange-700" },
  Store: { icon: "🏪", color: "bg-gray-100 text-gray-700" },
  store: { icon: "🏪", color: "bg-gray-100 text-gray-700" },
  bar: { icon: "🍷", color: "bg-amber-100 text-amber-700" },
  restaurant: { icon: "🍽️", color: "bg-rose-100 text-rose-700" },
};

export default function ResultCard({
  result,
  products = [],
  isLoadingProducts = false,
}: ResultCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const typeConfig = result.locationType
    ? locationTypeConfig[result.locationType] || { icon: "📍", color: "bg-gray-100 text-gray-700" }
    : { icon: "📍", color: "bg-gray-100 text-gray-700" };

  const typeLabel = result.locationType || "Location";

  // Build location string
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
    <div className="group bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-wine-200 transition-all duration-300 overflow-hidden">
      {/* Main Content */}
      <div className="p-4 sm:p-5">
        {/* Mobile: Stack layout, Desktop: Side by side */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
          {/* Left: Icon & Info */}
          <div className="flex gap-3 sm:gap-4 min-w-0 flex-1">
            {/* Type Icon */}
            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-xl sm:text-2xl shrink-0 ${typeConfig.color}`}>
              {typeConfig.icon}
            </div>

            {/* Info */}
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-gray-900 text-base sm:text-lg leading-tight group-hover:text-wine-900 transition-colors">
                {result.name}
              </h3>

              <div className="flex items-start gap-1.5 sm:gap-2 mt-1">
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <p className="text-xs sm:text-sm text-gray-500 line-clamp-2 sm:truncate">
                  {locationString}
                </p>
              </div>

              {/* Type Badge */}
              <div className="mt-2">
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full ${typeConfig.color}`}>
                  {typeLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Distance — on mobile, show inline with actions */}
          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 sm:gap-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 sm:text-right shrink-0">
            <div className="flex items-center gap-1 text-wine-900">
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              <span className="text-xl sm:text-2xl font-bold">{result.distance}</span>
              <span className="text-xs sm:text-sm font-medium">mi away</span>
            </div>
            <a
              href={searchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 sm:mt-2 text-xs text-wine-700 hover:text-wine-900 underline-offset-2 hover:underline bg-wine-50 sm:bg-transparent px-2 py-1 sm:p-0 rounded-lg sm:rounded-none"
            >
              <span>Search</span>
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 3h7m0 0v7m0-7L10 14"
                />
              </svg>
            </a>
          </div>
        </div>

        {/* Verified Badge */}
        {result.hasNaWine && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <span className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 text-sm font-medium px-3 py-1.5 rounded-lg border border-emerald-200">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              Verified: Non-alcoholic wine available
            </span>
          </div>
        )}
      </div>

      {/* Expandable Product Section */}
      {showProductSection && (
        <div className="border-t border-gray-100">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full px-5 py-3 flex items-center justify-between text-left bg-gradient-to-r from-wine-50 to-transparent hover:from-wine-100 transition-colors"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-wine-900">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              {isLoadingProducts
                ? "Loading wines..."
                : `${products.length} NA wine${products.length !== 1 ? "s" : ""} you might find here`}
            </span>
            <svg
              className={`w-5 h-5 text-wine-600 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {isExpanded && (
            <div className="px-5 pb-5 space-y-3 bg-gray-50/50">
              {isLoadingProducts ? (
                <div className="flex items-center justify-center gap-3 py-8 text-gray-500">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Loading wine details...</span>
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
