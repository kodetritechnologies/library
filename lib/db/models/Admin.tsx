import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface IAdmin {
  key?: string;
  name: string;
  email: string;
  password: string;
  role: "admin" | "staff";
  isActive?: boolean;
  otp?: string;
  otpExpiresAt?: Date;
  otpAttempts?: number;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const AdminSchema = new Schema<IAdmin>(
  {
    key: {
      type: String,
      trim: true,
    },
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
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["admin", "staff"],
      default: "admin",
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

AdminSchema.plugin(mongoosePaginate);

const existingAdminModel = mongoose.models.Admin as AppModel<IAdmin> | undefined;
if (
  existingAdminModel &&
  (!existingAdminModel.schema.path("isActive") ||
    !existingAdminModel.schema.path("otp") ||
    !existingAdminModel.schema.path("otpExpiresAt") ||
    !existingAdminModel.schema.path("otpAttempts"))
) {
  delete mongoose.models.Admin;
}

const Admin: AppModel<IAdmin> =
  (mongoose.models.Admin as AppModel<IAdmin>) ||
  mongoose.model<IAdmin, AppModel<IAdmin>>("Admin", AdminSchema);

export default Admin;
