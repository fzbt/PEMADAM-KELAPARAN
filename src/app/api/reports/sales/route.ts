import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Transaction, TransactionDetail, User } from "@/lib/models";
import { getAuthUser } from "@/lib/auth";

function serializeDoc(doc: any) {
  if (!doc) return doc;
  const obj = doc.toObject ? doc.toObject() : doc;
  if (obj._id) obj.id = obj._id.toString();
  delete obj._id;
  delete obj.__v;
  // Handle nested populated fields
  if (obj.kasirId && typeof obj.kasirId === "object") {
    const kasir = obj.kasirId;
    if (kasir._id) kasir.id = kasir._id.toString();
    delete kasir._id;
    delete kasir.__v;
    delete kasir.password;
    obj.kasir = kasir;
    delete obj.kasirId;
  }
  if (obj.productId && typeof obj.productId === "object") {
    const product = obj.productId;
    if (product._id) product.id = product._id.toString();
    delete product._id;
    delete product.__v;
    obj.product = product;
    delete obj.productId;
  }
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
        { error: "Hanya admin yang dapat mengakses laporan penjualan" },
        { status: 403 }
      );
    }

    await connectDB();

    const search = request.nextUrl.searchParams.get("search") || "";
    const startDate = request.nextUrl.searchParams.get("startDate") || "";
    const endDate = request.nextUrl.searchParams.get("endDate") || "";
    const page = parseInt(request.nextUrl.searchParams.get("page") || "1", 10);
    const limit = parseInt(request.nextUrl.searchParams.get("limit") || "20", 10);
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};

    // Date range filter
    if (startDate || endDate) {
      const dateFilter: Record<string, Date> = {};
      if (startDate) {
        dateFilter.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.$lte = end;
      }
      filter.createdAt = dateFilter;
    }

    // Search by kasir username
    if (search) {
      const kasirs = await User.find({
        username: { $regex: search, $options: "i" },
      }).select("_id");
      const kasirIds = kasirs.map((k) => k._id);
      filter.kasirId = { $in: kasirIds };
    }

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate("kasirId")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Transaction.countDocuments(filter),
    ]);

    // Fetch transaction details for each transaction
    const serializedTransactions = [];
    for (const txn of transactions) {
      const details = await TransactionDetail.find({
        transactionId: txn._id,
      }).populate("productId");

      const serialized = serializeDoc(txn);
      serialized.transactionDetails = serializeDocs(details).map((d: any) => ({
        id: d.id,
        transactionId: d.transactionId,
        productId: d.product.id,
        quantity: d.quantity,
        subtotal: d.subtotal,
        product: d.product,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
      }));
      serializedTransactions.push(serialized);
    }

    // Summary
    const summaryResult = await Transaction.aggregate([
      ...(Object.keys(filter).length > 0 ? [{ $match: filter }] : []),
      {
        $group: {
          _id: null,
          totalPrice: { $sum: "$totalPrice" },
        },
      },
    ]);

    return NextResponse.json({
      transactions: serializedTransactions,
      summary: {
        totalSales: summaryResult.length > 0 ? summaryResult[0].totalPrice : 0,
        totalTransactions: total,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Sales report error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
