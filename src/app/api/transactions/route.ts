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

    const search = request.nextUrl.searchParams.get("search") || "";
    const startDate = request.nextUrl.searchParams.get("startDate") || "";
    const endDate = request.nextUrl.searchParams.get("endDate") || "";
    const page = parseInt(request.nextUrl.searchParams.get("page") || "1", 10);
    const limit = parseInt(request.nextUrl.searchParams.get("limit") || "20", 10);
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    // Kasir only sees their own transactions
    if (authUser.role === "kasir") {
      where.kasirId = authUser.id;
    }

    // Date filter
    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {};
      if (startDate) {
        dateFilter.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.lte = end;
      }
      where.createdAt = dateFilter;
    }

    // Search by kasir username
    if (search) {
      where.kasir = {
        username: { contains: search },
      };
    }

    const [transactions, total] = await Promise.all([
      db.transaction.findMany({
        where,
        include: {
          kasir: {
            select: { id: true, username: true, role: true },
          },
          transactionDetails: {
            include: {
              product: {
                select: { id: true, name: true, price: true, category: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      db.transaction.count({ where }),
    ]);

    return NextResponse.json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get transactions error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json(
        { error: "Tidak terautentikasi" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { items, payment } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Item transaksi wajib diisi" },
        { status: 400 }
      );
    }

    if (payment === undefined || payment === null || typeof payment !== "number") {
      return NextResponse.json(
        { error: "Jumlah pembayaran wajib diisi" },
        { status: 400 }
      );
    }

    // Validate items and get product info
    const productIds = items.map((item: { productId: string; quantity: number }) => item.productId);
    const products = await db.product.findMany({
      where: { id: { in: productIds } },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Validate all products exist and have sufficient stock
    let totalPrice = 0;
    const details: { productId: string; quantity: number; subtotal: number }[] = [];

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return NextResponse.json(
          { error: `Produk dengan ID ${item.productId} tidak ditemukan` },
          { status: 404 }
        );
      }

      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `Stok ${product.name} tidak mencukupi (sisa: ${product.stock})` },
          { status: 400 }
        );
      }

      const subtotal = product.price * item.quantity;
      totalPrice += subtotal;

      details.push({
        productId: item.productId,
        quantity: item.quantity,
        subtotal,
      });
    }

    if (payment < totalPrice) {
      return NextResponse.json(
        { error: "Jumlah pembayaran kurang dari total harga" },
        { status: 400 }
      );
    }

    const change = payment - totalPrice;

    // Create transaction with details
    const transaction = await db.transaction.create({
      data: {
        kasirId: authUser.id,
        totalPrice,
        payment,
        change,
        transactionDetails: {
          create: details.map((d) => ({
            productId: d.productId,
            quantity: d.quantity,
            subtotal: d.subtotal,
          })),
        },
      },
      include: {
        kasir: {
          select: { id: true, username: true, role: true },
        },
        transactionDetails: {
          include: {
            product: {
              select: { id: true, name: true, price: true, category: true },
            },
          },
        },
      },
    });

    // Decrement stock for each product
    for (const item of items) {
      await db.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    console.error("Create transaction error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
