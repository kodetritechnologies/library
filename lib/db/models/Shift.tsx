import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface IShift {
  name: string;
  startTime: string;
  endTime: string;
  priceMultiplier: number;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ShiftSchema = new Schema<IShift>(
  {
    name: { type: String, required: true, trim: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    priceMultiplier: { type: Number, default: 1, min: 0 },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

ShiftSchema.plugin(mongoosePaginate);

const Shift: AppModel<IShift> =
  (mongoose.models.Shift as AppModel<IShift>) ||
  mongoose.model<IShift, AppModel<IShift>>("Shift", ShiftSchema);

export default Shift;
