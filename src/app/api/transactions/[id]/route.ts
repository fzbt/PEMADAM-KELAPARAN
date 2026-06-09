import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Transaction, TransactionDetail } from "@/lib/models";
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json(
        { error: "Tidak terautentikasi" },
        { status: 401 }
      );
    }

    await connectDB();

    const { id } = await params;
    const transaction = await Transaction.findById(id).populate("kasirId");

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaksi tidak ditemukan" },
        { status: 404 }
      );
    }

    // Kasir can only see their own transactions
    if (authUser.role === "kasir" && transaction.kasirId._id.toString() !== authUser.id) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke transaksi ini" },
        { status: 403 }
      );
    }

    const details = await TransactionDetail.find({
      transactionId: transaction._id,
    }).populate("productId");

    const serialized = serializeDoc(transaction);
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

    return NextResponse.json({ transaction: serialized });
  } catch (error) {
    console.error("Get transaction error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
