import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface IBooking {
  customerId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  planId?: string;
  planName: string;
  planPrice: number;
  seatId?: string;
  seatNumber?: string;
  shift: string;
  startDate: string;
  endDate?: string;
  durationDays: number;
  discount: number;
  securityDeposit: number;
  amountPaid: number;
  paymentStatus: "pending" | "partial" | "paid";
  paymentMode?: "Cash" | "UPI" | "Online" | "Bank";
  renewalCount: number;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  couponCode?: string;
  isDemoOrder?: boolean;
  lastReminderSentAt?: string;
  notes?: string;
  status: "new" | "confirmed" | "cancelled";
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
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
      required: true,
      lowercase: true,
      trim: true,
    },
    customerPhone: {
      type: String,
      default: "",
      trim: true,
    },
    planId: {
      type: String,
      trim: true,
    },
    seatId: {
      type: String,
      trim: true,
    },
    seatNumber: {
      type: String,
      trim: true,
      uppercase: true,
    },
    planName: {
      type: String,
      required: true,
      trim: true,
    },
    planPrice: {
      type: Number,
      default: 0,
    },
    shift: {
      type: String,
      default: "Morning (6 AM - 12 PM)",
      trim: true,
    },
    startDate: {
      type: String,
      required: true,
    },
    endDate: {
      type: String,
      trim: true,
    },
    durationDays: {
      type: Number,
      default: 30,
      min: 1,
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
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "partial", "paid"],
      default: "pending",
    },
    paymentMode: {
      type: String,
      enum: ["Cash", "UPI", "Online", "Bank"],
      default: "Cash",
    },
    renewalCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    razorpayOrderId: {
      type: String,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
    },
    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    isDemoOrder: {
      type: Boolean,
      default: false,
    },
    lastReminderSentAt: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["new", "confirmed", "cancelled"],
      default: "new",
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

BookingSchema.plugin(mongoosePaginate);

const Booking: AppModel<IBooking> =
  (mongoose.models.Booking as AppModel<IBooking>) ||
  mongoose.model<IBooking, AppModel<IBooking>>("Booking", BookingSchema);

export default Booking;
