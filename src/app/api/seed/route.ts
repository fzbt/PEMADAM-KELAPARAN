import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { User, Product, Transaction, TransactionDetail } from "@/lib/models";
import { hashPassword } from "@/lib/auth";

export async function POST() {
  try {
    await connectDB();

    // Seed admin user using upsert
    const adminPassword = await hashPassword("admin123");
    const admin = await User.findOneAndUpdate(
      { username: "admin" },
      { $setOnInsert: { username: "admin", password: adminPassword, role: "admin" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Seed kasir user using upsert
    const kasirPassword = await hashPassword("kasir123");
    const kasir = await User.findOneAndUpdate(
      { username: "kasir" },
      { $setOnInsert: { username: "kasir", password: kasirPassword, role: "kasir" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Delete all existing data (order matters)
    await TransactionDetail.deleteMany({});
    await Transaction.deleteMany({});
    await Product.deleteMany({});

    // Seed products
    const products = await Product.insertMany([
      { name: "Es Teh", price: 5000, stock: 50, category: "Minuman", image: "" },
      { name: "Es Milo", price: 6000, stock: 40, category: "Minuman", image: "" },
      { name: "Dimsum Mentai", price: 15000, stock: 30, category: "Makanan", image: "" },
      { name: "Roti Bakar Selai Coklat", price: 6000, stock: 25, category: "Makanan", image: "" },
      { name: "Roti Bakar Selai Taro", price: 6000, stock: 25, category: "Makanan", image: "" },
      { name: "Roti Bakar Selai Vanila", price: 6000, stock: 25, category: "Makanan", image: "" },
      { name: "Roti Bakar Selai Keju", price: 6000, stock: 25, category: "Makanan", image: "" },
    ]);

    return NextResponse.json({
      message: "Database berhasil di-seed",
      data: {
        users: { admin: admin.username, kasir: kasir.username },
        productsCount: products.length,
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
