import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface IPayment {
  receiptNumber: string;
  bookingId?: string;
  customerId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  planName?: string;
  seatNumber?: string;
  amount: number;
  discount: number;
  securityDeposit: number;
  paymentMode: "Cash" | "UPI" | "Online" | "Bank";
  transactionRef?: string;
  status: "paid" | "partial" | "pending" | "refunded";
  paidAt: string;
  notes?: string;
  collectedBy?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    bookingId: {
      type: String,
      trim: true,
    },
    customerId: {
      type: String,
      trim: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },
    customerPhone: {
      type: String,
      trim: true,
    },
    planName: {
      type: String,
      trim: true,
    },
    seatNumber: {
      type: String,
      trim: true,
      uppercase: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    securityDeposit: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMode: {
      type: String,
      enum: ["Cash", "UPI", "Online", "Bank"],
      default: "Cash",
    },
    transactionRef: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["paid", "partial", "pending", "refunded"],
      default: "paid",
    },
    paidAt: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    collectedBy: {
      type: String,
      trim: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

PaymentSchema.index(
  { transactionRef: 1 },
  { unique: true, sparse: true }
);

PaymentSchema.plugin(mongoosePaginate);

const Payment: AppModel<IPayment> =
  (mongoose.models.Payment as AppModel<IPayment>) ||
  mongoose.model<IPayment, AppModel<IPayment>>("Payment", PaymentSchema);

export default Payment;
