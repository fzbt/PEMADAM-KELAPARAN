import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Transaction } from "@/lib/models";
import { getAuthUser } from "@/lib/auth";
import mongoose from "mongoose";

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

    await connectDB();

    // Convert string ID to ObjectId for aggregation
    const kasirObjectId = new mongoose.Types.ObjectId(authUser.id);

    // My total transactions count
    const myTotalTransactions = await Transaction.countDocuments({
      kasirId: authUser.id,
    });

    // My total sales amount
    const mySalesResult = await Transaction.aggregate([
      {
        $match: { kasirId: kasirObjectId },
      },
      {
        $group: {
          _id: null,
          totalPrice: { $sum: "$totalPrice" },
        },
      },
    ]);
    const myTotalSales = mySalesResult.length > 0 ? mySalesResult[0].totalPrice : 0;

    // Today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // My today's transactions count
    const myTodayTransactions = await Transaction.countDocuments({
      kasirId: authUser.id,
      createdAt: { $gte: today, $lte: todayEnd },
    });

    // My today's sales amount
    const myTodaySalesResult = await Transaction.aggregate([
      {
        $match: {
          kasirId: kasirObjectId,
          createdAt: { $gte: today, $lte: todayEnd },
        },
      },
      {
        $group: {
          _id: null,
          totalPrice: { $sum: "$totalPrice" },
        },
      },
    ]);
    const myTodaySales = myTodaySalesResult.length > 0 ? myTodaySalesResult[0].totalPrice : 0;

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