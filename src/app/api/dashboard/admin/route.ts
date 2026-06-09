import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Transaction, Product } from "@/lib/models";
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
        { error: "Hanya admin yang dapat mengakses dashboard admin" },
        { status: 403 }
      );
    }

    await connectDB();

    // Total sales amount
    const totalSalesResult = await Transaction.aggregate([
      {
        $group: {
          _id: null,
          totalPrice: { $sum: "$totalPrice" },
        },
      },
    ]);
    const totalSales = totalSalesResult.length > 0 ? totalSalesResult[0].totalPrice : 0;

    // Total transactions count
    const totalTransactions = await Transaction.countDocuments({});

    // Total products count
    const totalProducts = await Product.countDocuments({});

    // Low stock products (stock < 10)
    const lowStockProducts = await Product.find({ stock: { $lt: 10 } }).sort({ stock: 1 });

    // Today's sales
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const todaySalesResult = await Transaction.aggregate([
      {
        $match: {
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
    const todaySales = todaySalesResult.length > 0 ? todaySalesResult[0].totalPrice : 0;

    const todayTransactions = await Transaction.countDocuments({
      createdAt: { $gte: today, $lte: todayEnd },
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

      const dayResult = await Transaction.aggregate([
        {
          $match: {
            createdAt: { $gte: dayStart, $lte: dayEnd },
          },
        },
        {
          $group: {
            _id: null,
            totalPrice: { $sum: "$totalPrice" },
          },
        },
      ]);

      const dayCount = await Transaction.countDocuments({
        createdAt: { $gte: dayStart, $lte: dayEnd },
      });

      dailySales.push({
        date: dayStart.toISOString().split("T")[0],
        total: dayResult.length > 0 ? dayResult[0].totalPrice : 0,
        count: dayCount,
      });
    }

    return NextResponse.json({
      totalSales,
      totalTransactions,
      totalProducts,
      lowStockProducts: serializeDocs(lowStockProducts),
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
