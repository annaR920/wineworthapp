import { NextRequest, NextResponse } from "next/server";
import { searchNAWineProducts, Product } from "@/lib/products";

interface ProductsResponse {
  products: Product[];
  count: number;
  query: string;
}

interface ProductsErrorResponse {
  error: string;
}

export async function GET(
  request: NextRequest
): Promise<NextResponse<ProductsResponse | ProductsErrorResponse>> {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("q") || "wine";

  try {
    const products = await searchNAWineProducts(query);

    return NextResponse.json({
      products,
      count: products.length,
      query,
    });
  } catch (error) {
    console.error("Product search error:", error);

    const message =
      process.env.NODE_ENV === "development" && error instanceof Error
        ? error.message
        : "An error occurred while searching for products.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
