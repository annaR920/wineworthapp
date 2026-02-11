import { LocationResult, GeocodedLocation } from "@/types";
import { Product } from "@/lib/products";
import ResultCard from "./ResultCard";

interface ResultsListProps {
  results: LocationResult[];
  totalCount?: number;
  searchedLocation: GeocodedLocation | null;
  isLoading: boolean;
  error: string | null;
  hasSearched: boolean;
  products?: Product[];
  isLoadingProducts?: boolean;
  favoriteLocationIds?: Set<string>;
  onToggleFavoriteLocation?: (locationId: string) => void;
}

export default function ResultsList({
  results,
  totalCount,
  searchedLocation,
  isLoading,
  error,
  hasSearched,
  products = [],
  isLoadingProducts = false,
  favoriteLocationIds,
  onToggleFavoriteLocation,
}: ResultsListProps) {
  // Loading state
  if (isLoading) {
    return (
      <div className="mt-8 text-center">
        <div className="inline-flex items-center gap-2 text-gray-500">
          <svg
            className="animate-spin h-5 w-5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="text-sm">Finding places near you...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="mt-8 text-center">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 max-w-md mx-auto">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  // Initial state (no search yet)
  if (!hasSearched) {
    return null;
  }

  // Empty results state
  if (results.length === 0) {
    return (
      <div className="mt-8 text-center">
        <div className="bg-gray-50 rounded-2xl p-6 max-w-md mx-auto">
          <p className="text-gray-600 text-sm">
            No places with non-alcoholic wine found near{" "}
            <span className="font-medium">{searchedLocation?.formatted}</span>.
          </p>
          <p className="text-gray-400 text-xs mt-2">
            Try expanding your search radius or searching a different location.
          </p>
        </div>
      </div>
    );
  }

  // Results state
  return (
    <div className="mt-6">
      {searchedLocation && (
        <div className="text-center mb-4">
          <p className="text-gray-500 text-sm">
            Showing <span className="font-bold text-gray-900">{totalCount ?? results.length}</span>{" "}
            {(totalCount ?? results.length) === 1 ? "place" : "places"} near{" "}
            <span className="font-medium">{searchedLocation.formatted}</span>
          </p>
        </div>
      )}
      <div className="space-y-3">
        {results.map((result) => (
          <ResultCard
            key={result.id}
            result={result}
            products={products}
            isLoadingProducts={isLoadingProducts}
            isFavorite={favoriteLocationIds?.has(String(result.id)) ?? false}
            onToggleFavorite={onToggleFavoriteLocation}
          />
        ))}
      </div>
    </div>
  );
}
