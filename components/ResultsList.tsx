import { LocationResult, GeocodedLocation } from "@/types";
import { Product } from "@/lib/products";
import ResultCard from "./ResultCard";

interface ResultsListProps {
  results: LocationResult[];
  searchedLocation: GeocodedLocation | null;
  isLoading: boolean;
  error: string | null;
  hasSearched: boolean;
  products?: Product[];
  isLoadingProducts?: boolean;
}

export default function ResultsList({
  results,
  searchedLocation,
  isLoading,
  error,
  hasSearched,
  products = [],
  isLoadingProducts = false,
}: ResultsListProps) {
  // Loading state
  if (isLoading) {
    return (
      <div className="mt-8 text-center">
        <div className="inline-flex items-center gap-2 text-gray-600">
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
          Finding places near you...
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="mt-8 text-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-w-md mx-auto">
          <p className="text-red-700">{error}</p>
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
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 max-w-md mx-auto">
          <p className="text-gray-600">
            No places with non-alcoholic wine found near{" "}
            <span className="font-medium">{searchedLocation?.formatted}</span>.
          </p>
          <p className="text-gray-500 text-sm mt-2">
            Try expanding your search radius or searching a different location.
          </p>
        </div>
      </div>
    );
  }

  // Results state
  return (
    <div className="mt-8">
      {searchedLocation && (
        <div className="text-center mb-6">
          <p className="text-gray-600">
            Showing <span className="font-semibold">{results.length}</span>{" "}
            {results.length === 1 ? "place" : "places"} near{" "}
            <span className="font-medium">{searchedLocation.formatted}</span>
          </p>
        </div>
      )}
      <div className="space-y-3 max-w-lg mx-auto">
        {results.map((result) => (
          <ResultCard
            key={result.id}
            result={result}
            products={products}
            isLoadingProducts={isLoadingProducts}
          />
        ))}
      </div>
    </div>
  );
}
