import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json(
        { error: "Tidak terautentikasi" },
        { status: 401 }
      );
    }

    if (authUser.role !== "admin") {
      return NextResponse.json(
        { error: "Hanya admin yang dapat mengakses laporan stok" },
        { status: 403 }
      );
    }

    const search = request.nextUrl.searchParams.get("search") || "";
    const category = request.nextUrl.searchParams.get("category") || "";
    const sortByStock = request.nextUrl.searchParams.get("sortByStock") === "true";

    const where: Record<string, unknown> = {};

    if (search) {
      where.name = { contains: search };
    }

    if (category) {
      where.category = category;
    }

    const products = await db.product.findMany({
      where,
      orderBy: sortByStock ? { stock: "asc" } : { name: "asc" },
    });

    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
    const lowStockCount = products.filter((p) => p.stock < 10).length;
    const outOfStockCount = products.filter((p) => p.stock === 0).length;

    return NextResponse.json({
      products,
      summary: {
        totalProducts: products.length,
        totalStock,
        lowStockCount,
        outOfStockCount,
      },
    });
  } catch (error) {
    console.error("Stock report error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
