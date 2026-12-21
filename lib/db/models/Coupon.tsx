import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface ICoupon {
  code: string;
  discountType: "flat" | "percent";
  discountValue: number;
  minAmount?: number;
  maxUses?: number;
  usedCount?: number;
  validTill?: string;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const CouponSchema = new Schema<ICoupon>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    discountType: {
      type: String,
      enum: ["flat", "percent"],
      default: "flat",
    },
    discountValue: { type: Number, required: true, min: 1 },
    minAmount: { type: Number, default: 0, min: 0 },
    maxUses: { type: Number, default: 0, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    validTill: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

CouponSchema.plugin(mongoosePaginate);

const Coupon: AppModel<ICoupon> =
  (mongoose.models.Coupon as AppModel<ICoupon>) ||
  mongoose.model<ICoupon, AppModel<ICoupon>>("Coupon", CouponSchema);

export default Coupon;
