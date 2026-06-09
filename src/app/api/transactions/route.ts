import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Transaction, TransactionDetail, Product, User } from "@/lib/models";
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
  if (obj.transactionId && typeof obj.transactionId === "object") {
    const transaction = obj.transactionId;
    if (transaction._id) transaction.id = transaction._id.toString();
    delete transaction._id;
    delete transaction.__v;
    obj.transaction = transaction;
    delete obj.transactionId;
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

    await connectDB();

    const search = request.nextUrl.searchParams.get("search") || "";
    const startDate = request.nextUrl.searchParams.get("startDate") || "";
    const endDate = request.nextUrl.searchParams.get("endDate") || "";
    const page = parseInt(request.nextUrl.searchParams.get("page") || "1", 10);
    const limit = parseInt(request.nextUrl.searchParams.get("limit") || "20", 10);
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};

    // Kasir only sees their own transactions
    if (authUser.role === "kasir") {
      filter.kasirId = authUser.id;
    }

    // Date filter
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
    let kasirIds: string[] | null = null;
    if (search) {
      const kasirs = await User.find({
        username: { $regex: search, $options: "i" },
      }).select("_id");
      kasirIds = kasirs.map((k) => k._id.toString());
      filter.kasirId = { $in: kasirIds };
      // If also filtering by kasirId (kasir role), merge the filters
      if (authUser.role === "kasir") {
        filter.kasirId = { $in: kasirIds, $eq: authUser.id };
        // Actually, for kasir, just use authUser.id since they can only see their own
        filter.kasirId = authUser.id;
      }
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

    return NextResponse.json({
      transactions: serializedTransactions,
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

    await connectDB();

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
    const products = await Product.find({ _id: { $in: productIds } });

    const productMap = new Map(products.map((p) => [p._id.toString(), p]));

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

    // Start a session for atomicity
    const session = await Transaction.startSession();
    let transaction;

    try {
      session.startTransaction();

      // Create transaction
      const [createdTxn] = await Transaction.create(
        [
          {
            kasirId: authUser.id,
            totalPrice,
            payment,
            change,
          },
        ],
        { session }
      );

      // Create transaction details
      const detailDocs = details.map((d) => ({
        transactionId: createdTxn._id,
        productId: d.productId,
        quantity: d.quantity,
        subtotal: d.subtotal,
      }));

      await TransactionDetail.create(detailDocs, { session });

      // Decrement stock for each product
      for (const item of items) {
        await Product.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: -item.quantity } },
          { session }
        );
      }

      await session.commitTransaction();

      // Fetch the complete transaction with relations (outside session is fine for reads)
      transaction = await Transaction.findById(createdTxn._id).populate("kasirId");
      const txDetails = await TransactionDetail.find({
        transactionId: createdTxn._id,
      }).populate("productId");

      const serialized = serializeDoc(transaction);
      serialized.transactionDetails = serializeDocs(txDetails).map((d: any) => ({
        id: d.id,
        transactionId: d.transactionId,
        productId: d.product.id,
        quantity: d.quantity,
        subtotal: d.subtotal,
        product: d.product,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
      }));

      return NextResponse.json({ transaction: serialized }, { status: 201 });
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error("Create transaction error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
