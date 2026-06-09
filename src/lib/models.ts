import mongoose, { Schema, Document } from 'mongoose';

// ==================== USER ====================
export interface IUser extends Document {
  username: string;
  password: string;
  role: 'admin' | 'kasir';
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'kasir'], default: 'kasir' },
}, { timestamps: true });

// ==================== PRODUCT ====================
export interface IProduct extends Document {
  name: string;
  price: number;
  stock: number;
  image: string;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  stock: { type: Number, default: 0 },
  image: { type: String, default: '' },
  category: { type: String, default: 'Lainnya' },
}, { timestamps: true });

// ==================== TRANSACTION ====================
export interface ITransaction extends Document {
  kasirId: mongoose.Types.ObjectId;
  totalPrice: number;
  payment: number;
  change: number;
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new Schema<ITransaction>({
  kasirId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  totalPrice: { type: Number, required: true },
  payment: { type: Number, required: true },
  change: { type: Number, required: true },
}, { timestamps: true });

// ==================== TRANSACTION DETAIL ====================
export interface ITransactionDetail extends Document {
  transactionId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  quantity: number;
  subtotal: number;
  createdAt: Date;
  updatedAt: Date;
}

const TransactionDetailSchema = new Schema<ITransactionDetail>({
  transactionId: { type: Schema.Types.ObjectId, ref: 'Transaction', required: true },
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true },
  subtotal: { type: Number, required: true },
}, { timestamps: true });

// Prevent model overwrite on hot reload
export const User = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
export const Product = mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
export const Transaction = mongoose.models.Transaction || mongoose.model<ITransaction>('Transaction', TransactionSchema);
export const TransactionDetail = mongoose.models.TransactionDetail || mongoose.model<ITransactionDetail>('TransactionDetail', TransactionDetailSchema);
