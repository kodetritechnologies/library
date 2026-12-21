import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface ILocker {
  lockerNumber: string;
  assignedToName?: string;
  assignedToEmail?: string;
  depositAmount: number;
  depositStatus: "none" | "paid" | "refunded";
  status: "available" | "occupied" | "maintenance";
  notes?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const LockerSchema = new Schema<ILocker>(
  {
    lockerNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    assignedToName: { type: String, default: "", trim: true },
    assignedToEmail: { type: String, default: "", lowercase: true, trim: true },
    depositAmount: { type: Number, default: 0, min: 0 },
    depositStatus: {
      type: String,
      enum: ["none", "paid", "refunded"],
      default: "none",
    },
    status: {
      type: String,
      enum: ["available", "occupied", "maintenance"],
      default: "available",
    },
    notes: { type: String, default: "", trim: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

LockerSchema.plugin(mongoosePaginate);

const Locker: AppModel<ILocker> =
  (mongoose.models.Locker as AppModel<ILocker>) ||
  mongoose.model<ILocker, AppModel<ILocker>>("Locker", LockerSchema);

export default Locker;
