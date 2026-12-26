import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface ICustomer {
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  password: string;
  examTarget?: string;
  idType?: "Aadhaar" | "College ID" | "PAN" | "Driving License" | "Other";
  idNumber?: string;
  address?: string;
  emergencyContact?: string;
  referralCode?: string;
  referredBy?: string;
  isActive: boolean;
  otp?: string;
  otpExpiresAt?: Date;
  otpAttempts?: number;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    avatar: {
      type: String,
      default: "",
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    examTarget: {
      type: String,
      default: "",
      trim: true,
    },
    idType: {
      type: String,
      enum: ["Aadhaar", "College ID", "PAN", "Driving License", "Other"],
    },
    idNumber: {
      type: String,
      default: "",
      trim: true,
    },
    address: {
      type: String,
      default: "",
      trim: true,
    },
    emergencyContact: {
      type: String,
      default: "",
      trim: true,
    },
    referralCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    referredBy: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    otp: { type: String },
    otpExpiresAt: { type: Date },
    otpAttempts: { type: Number, default: 0 },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

CustomerSchema.plugin(mongoosePaginate);

// Clear stale cached model in dev HMR if schema fields (like avatar) were added
if (
  mongoose.models.Customer &&
  (!mongoose.models.Customer.schema.path("avatar") ||
    !mongoose.models.Customer.schema.path("otpAttempts"))
) {
  delete mongoose.models.Customer;
}

const Customer: AppModel<ICustomer> =
  (mongoose.models.Customer as AppModel<ICustomer>) ||
  mongoose.model<ICustomer, AppModel<ICustomer>>("Customer", CustomerSchema);

export default Customer;
