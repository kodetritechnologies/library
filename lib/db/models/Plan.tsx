import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface IPlan {
  name: string;
  slug: string;
  duration: string;
  price: number;
  billingPeriod: string;
  description?: string;
  icon?: string;
  features: string[];
  isBestValue: boolean;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const PlanSchema = new Schema<IPlan>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    duration: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    billingPeriod: {
      type: String,
      default: "Monthly",
    },
    description: {
      type: String,
      trim: true,
    },
    icon: {
      type: String,
      default: "Clock",
      trim: true,
    },
    features: {
      type: [String],
      default: [],
    },
    isBestValue: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

PlanSchema.plugin(mongoosePaginate);

const Plan: AppModel<IPlan> =
  (mongoose.models.Plan as AppModel<IPlan>) ||
  mongoose.model<IPlan, AppModel<IPlan>>("Plan", PlanSchema);

export default Plan;
