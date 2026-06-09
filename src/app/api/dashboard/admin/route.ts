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
        { error: "Hanya admin yang dapat mengakses dashboard admin" },
        { status: 403 }
      );
    }

    // Total sales amount
    const totalSalesResult = await db.transaction.aggregate({
      _sum: { totalPrice: true },
    });
    const totalSales = totalSalesResult._sum.totalPrice || 0;

    // Total transactions count
    const totalTransactions = await db.transaction.count();

    // Total products count
    const totalProducts = await db.product.count();

    // Low stock products (stock < 10)
    const lowStockProducts = await db.product.findMany({
      where: { stock: { lt: 10 } },
      orderBy: { stock: "asc" },
    });

    // Today's sales
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const todaySalesResult = await db.transaction.aggregate({
      _sum: { totalPrice: true },
      where: {
        createdAt: {
          gte: today,
          lte: todayEnd,
        },
      },
    });
    const todaySales = todaySalesResult._sum.totalPrice || 0;

    const todayTransactions = await db.transaction.count({
      where: {
        createdAt: {
          gte: today,
          lte: todayEnd,
        },
      },
    });

    // Daily sales data for the last 7 days
    const dailySales = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date();
      dayStart.setDate(dayStart.getDate() - i);
      dayStart.setHours(0, 0, 0, 0);

      const dayEnd = new Date();
      dayEnd.setDate(dayEnd.getDate() - i);
      dayEnd.setHours(23, 59, 59, 999);

      const dayResult = await db.transaction.aggregate({
        _sum: { totalPrice: true },
        where: {
          createdAt: {
            gte: dayStart,
            lte: dayEnd,
          },
        },
      });

      const dayCount = await db.transaction.count({
        where: {
          createdAt: {
            gte: dayStart,
            lte: dayEnd,
          },
        },
      });

      dailySales.push({
        date: dayStart.toISOString().split("T")[0],
        total: dayResult._sum.totalPrice || 0,
        count: dayCount,
      });
    }

    return NextResponse.json({
      totalSales,
      totalTransactions,
      totalProducts,
      lowStockProducts,
      todaySales,
      todayTransactions,
      dailySales,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
