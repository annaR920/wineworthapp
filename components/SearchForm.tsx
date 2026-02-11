"use client";

import { useState, FormEvent } from "react";
import { SearchRadius } from "@/types";

interface SearchFormProps {
  onSearch: (location: string, radius: SearchRadius) => void;
  isLoading: boolean;
  radius: SearchRadius;
}

export default function SearchForm({ onSearch, isLoading, radius }: SearchFormProps) {
  const [location, setLocation] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (location.trim()) {
      onSearch(location.trim(), radius);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <label
        htmlFor="location"
        className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wider"
      >
        Enter your location
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          id="location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Zip code, city, or city + country"
          className="flex-1 px-5 py-2.5 border border-gray-200 rounded-full focus:ring-2 focus:ring-peach-300 focus:border-peach-300 outline-none transition-all text-gray-900 placeholder-gray-400 bg-gray-50 text-sm"
          disabled={isLoading}
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={isLoading || !location.trim()}
          className="px-6 py-2.5 bg-gradient-to-r from-peach-400 to-coral-400 text-white font-semibold rounded-full hover:from-peach-500 hover:to-coral-500 focus:ring-2 focus:ring-peach-400 focus:ring-offset-2 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md text-sm whitespace-nowrap"
        >
          {isLoading ? (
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
  );
}
