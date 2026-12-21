import mongoose, { Schema, Model } from "mongoose";

export interface IPaymentConfig {
  provider: "razorpay";
  isActive: boolean;
  mode: "test" | "live";
  testKeyId: string;
  testKeySecret: string;
  liveKeyId: string;
  liveKeySecret: string;
  webhookSecret: string;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentConfigSchema = new Schema<IPaymentConfig>(
  {
    provider: {
      type: String,
      enum: ["razorpay"],
      default: "razorpay",
      unique: true,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    mode: {
      type: String,
      enum: ["test", "live"],
      default: "test",
    },
    testKeyId: { type: String, default: "", trim: true },
    testKeySecret: { type: String, default: "", trim: true },
    liveKeyId: { type: String, default: "", trim: true },
    liveKeySecret: { type: String, default: "", trim: true },
    webhookSecret: { type: String, default: "", trim: true },
    currency: { type: String, default: "INR", trim: true },
  },
  { timestamps: true }
);

const PaymentConfig: Model<IPaymentConfig> =
  mongoose.models.PaymentConfig ||
  mongoose.model<IPaymentConfig>("PaymentConfig", PaymentConfigSchema);

export default PaymentConfig;
