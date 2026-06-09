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

    if (authUser.role !== "kasir") {
      return NextResponse.json(
        { error: "Hanya kasir yang dapat mengakses dashboard kasir" },
        { status: 403 }
      );
    }

    // My total transactions count
    const myTotalTransactions = await db.transaction.count({
      where: { kasirId: authUser.id },
    });

    // My total sales amount
    const mySalesResult = await db.transaction.aggregate({
      _sum: { totalPrice: true },
      where: { kasirId: authUser.id },
    });
    const myTotalSales = mySalesResult._sum.totalPrice || 0;

    // Today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // My today's transactions count
    const myTodayTransactions = await db.transaction.count({
      where: {
        kasirId: authUser.id,
        createdAt: {
          gte: today,
          lte: todayEnd,
        },
      },
    });

    // My today's sales amount
    const myTodaySalesResult = await db.transaction.aggregate({
      _sum: { totalPrice: true },
      where: {
        kasirId: authUser.id,
        createdAt: {
          gte: today,
          lte: todayEnd,
        },
      },
    });
    const myTodaySales = myTodaySalesResult._sum.totalPrice || 0;

    return NextResponse.json({
      myTotalTransactions,
      myTotalSales,
      myTodayTransactions,
      myTodaySales,
    });
  } catch (error) {
    console.error("Kasir dashboard error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
