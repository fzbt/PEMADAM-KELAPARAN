import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Product } from "@/lib/models";
import { getAuthUser } from "@/lib/auth";

function serializeDoc(doc: any) {
  if (!doc) return doc;
  const obj = doc.toObject ? doc.toObject() : doc;
  if (obj._id) obj.id = obj._id.toString();
  delete obj._id;
  delete obj.__v;
  return obj;
}

function serializeDocs(docs: any[]) {
  return docs.map(serializeDoc);
}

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

    await connectDB();

    const search = request.nextUrl.searchParams.get("search") || "";
    const category = request.nextUrl.searchParams.get("category") || "";
    const sortByStock = request.nextUrl.searchParams.get("sortByStock") === "true";

    const filter: Record<string, unknown> = {};

    if (search) {
      filter.name = { $regex: search, $options: "i" };
    }

    if (category) {
      filter.category = category;
    }

    const sort = sortByStock ? { stock: 1 } : { name: 1 };
    const products = await Product.find(filter).sort(sort);

    const serializedProducts = serializeDocs(products);
    const totalStock = serializedProducts.reduce((sum: number, p: any) => sum + p.stock, 0);
    const lowStockCount = serializedProducts.filter((p: any) => p.stock < 10).length;
    const outOfStockCount = serializedProducts.filter((p: any) => p.stock === 0).length;

    return NextResponse.json({
      products: serializedProducts,
      summary: {
        totalProducts: serializedProducts.length,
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
