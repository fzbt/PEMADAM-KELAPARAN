import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function POST() {
  try {
    // Seed admin user
    const adminPassword = await hashPassword("admin123");
    const admin = await db.user.upsert({
      where: { username: "admin" },
      update: {},
      create: {
        username: "admin",
        password: adminPassword,
        role: "admin",
      },
    });

    // Seed kasir user
    const kasirPassword = await hashPassword("kasir123");
    const kasir = await db.user.upsert({
      where: { username: "kasir" },
      update: {},
      create: {
        username: "kasir",
        password: kasirPassword,
        role: "kasir",
      },
    });

    // Delete all existing data and recreate (order matters for foreign key constraints)
    await db.transactionDetail.deleteMany();
    await db.transaction.deleteMany();
    await db.product.deleteMany();

    const products = await db.product.createMany({
      data: [
        { name: "Es Teh", price: 5000, stock: 50, category: "Minuman", image: "" },
        { name: "Es Milo", price: 6000, stock: 40, category: "Minuman", image: "" },
        { name: "Dimsum Mentai", price: 15000, stock: 30, category: "Makanan", image: "" },
        { name: "Roti Bakar Selai Coklat", price: 6000, stock: 25, category: "Makanan", image: "" },
        { name: "Roti Bakar Selai Taro", price: 6000, stock: 25, category: "Makanan", image: "" },
        { name: "Roti Bakar Selai Vanila", price: 6000, stock: 25, category: "Makanan", image: "" },
        { name: "Roti Bakar Selai Keju", price: 6000, stock: 25, category: "Makanan", image: "" },
      ],
    });

    return NextResponse.json({
      message: "Database berhasil di-seed",
      data: {
        users: { admin: admin.username, kasir: kasir.username },
        productsCount: products.count,
      },
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat seeding database" },
      { status: 500 }
    );
  }
}
