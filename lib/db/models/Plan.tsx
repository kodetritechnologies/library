import mongoose, { Schema, Model } from "mongoose";

export interface IPlan {
  name: string;
  slug: string;
  duration: string;
  price: number;
  billingPeriod: string;
  description?: string;
  features: string[];
  isBestValue: boolean;
  isActive: boolean;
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
  },
  {
    timestamps: true,
  }
);

const Plan: Model<IPlan> =
  mongoose.models.Plan ||
  mongoose.model<IPlan>("Plan", PlanSchema);

export default Plan;