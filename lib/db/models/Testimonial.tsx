import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface ITestimonial {
  name: string;
  email?: string;
  role: string;
  image?: string;
  message: string;
  rating: number;
  status: "pending" | "approved" | "rejected";
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const TestimonialSchema = new Schema<ITestimonial>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      default: "Student",
      trim: true,
    },
    image: {
      type: String,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      default: 5,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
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

TestimonialSchema.plugin(mongoosePaginate);

const Testimonial: AppModel<ITestimonial> =
  (mongoose.models.Testimonial as AppModel<ITestimonial>) ||
  mongoose.model<ITestimonial, AppModel<ITestimonial>>(
    "Testimonial",
    TestimonialSchema
  );

export default Testimonial;
