import type { NextRequest } from "next/server";
import { findActivityProducts } from "@/lib/activity/catalog";

export function GET(request: NextRequest) {
  return Response.json({ products: findActivityProducts(request.nextUrl.searchParams.get("q") ?? "") });
}
