import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAuthUser } from "@/lib/auth";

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

    const { id } = await params;
    const transaction = await db.transaction.findUnique({
      where: { id },
      include: {
        kasir: {
          select: { id: true, username: true, role: true },
        },
        transactionDetails: {
          include: {
            product: {
              select: { id: true, name: true, price: true, category: true, image: true },
            },
          },
        },
      },
    });

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaksi tidak ditemukan" },
        { status: 404 }
      );
    }

    // Kasir can only see their own transactions
    if (authUser.role === "kasir" && transaction.kasirId !== authUser.id) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke transaksi ini" },
        { status: 403 }
      );
    }

    return NextResponse.json({ transaction });
  } catch (error) {
    console.error("Get transaction error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server" },
      { status: 500 }
    );
  }
}
