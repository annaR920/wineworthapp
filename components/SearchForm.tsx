"use client";

import { useState, FormEvent } from "react";
import { SearchRadius } from "@/types";

interface SearchFormProps {
  onSearch: (location: string, radius: SearchRadius) => void;
  isLoading: boolean;
}

export default function SearchForm({ onSearch, isLoading }: SearchFormProps) {
  const [location, setLocation] = useState("");
  const [radius, setRadius] = useState<SearchRadius>(10);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (location.trim()) {
      onSearch(location.trim(), radius);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md mx-auto">
      <div className="mb-4">
        <label
          htmlFor="location"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          Enter your location
        </label>
        <input
          type="text"
          id="location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Zip code, city, or city + country"
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-wine-900 focus:border-wine-900 outline-none transition-colors text-gray-900 placeholder-gray-400"
          disabled={isLoading}
          autoComplete="off"
        />
      </div>

      <div className="mb-6">
        <span className="block text-sm font-medium text-gray-700 mb-2">
          Search radius
        </span>
        <div className="flex gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setRadius(5)}
            className={`flex-1 py-3 sm:py-2 px-2 sm:px-4 rounded-lg border-2 font-medium text-sm sm:text-base transition-colors ${
              radius === 5
                ? "border-wine-900 bg-wine-900 text-white"
                : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
            }`}
            disabled={isLoading}
          >
            <span className="sm:hidden">5 mi</span>
            <span className="hidden sm:inline">5 miles</span>
          </button>
          <button
            type="button"
            onClick={() => setRadius(10)}
            className={`flex-1 py-3 sm:py-2 px-2 sm:px-4 rounded-lg border-2 font-medium text-sm sm:text-base transition-colors ${
              radius === 10
                ? "border-wine-900 bg-wine-900 text-white"
                : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
            }`}
            disabled={isLoading}
          >
            <span className="sm:hidden">10 mi</span>
            <span className="hidden sm:inline">10 miles</span>
          </button>
          <button
            type="button"
            onClick={() => setRadius(25)}
            className={`flex-1 py-3 sm:py-2 px-2 sm:px-4 rounded-lg border-2 font-medium text-sm sm:text-base transition-colors ${
              radius === 25
                ? "border-wine-900 bg-wine-900 text-white"
                : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
            }`}
            disabled={isLoading}
          >
            <span className="sm:hidden">25 mi</span>
            <span className="hidden sm:inline">25 miles</span>
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={isLoading || !location.trim()}
        className="w-full py-3 px-4 bg-wine-900 text-white font-semibold rounded-lg hover:bg-wine-800 focus:ring-2 focus:ring-wine-900 focus:ring-offset-2 outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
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
          "Search"
        )}
      </button>
    </form>
  );
}
