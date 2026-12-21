import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface INotice {
  title: string;
  message: string;
  priority: "normal" | "important";
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const NoticeSchema = new Schema<INotice>(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    priority: {
      type: String,
      enum: ["normal", "important"],
      default: "normal",
    },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

NoticeSchema.plugin(mongoosePaginate);

const Notice: AppModel<INotice> =
  (mongoose.models.Notice as AppModel<INotice>) ||
  mongoose.model<INotice, AppModel<INotice>>("Notice", NoticeSchema);

export default Notice;
