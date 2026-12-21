import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface ISeat {
  seatNumber: string;
  room: string;
  type: "Regular" | "Premium";
  features?: string[];
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const SeatSchema = new Schema<ISeat>(
  {
    seatNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    room: {
      type: String,
      default: "Main Hall",
      trim: true,
    },
    type: {
      type: String,
      enum: ["Regular", "Premium"],
      default: "Regular",
    },
    features: {
      type: [String],
      default: [],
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

SeatSchema.plugin(mongoosePaginate);

if (mongoose.models.Seat && !mongoose.models.Seat.schema.path("features")) {
  delete mongoose.models.Seat;
}

const Seat: AppModel<ISeat> =
  (mongoose.models.Seat as AppModel<ISeat>) ||
  mongoose.model<ISeat, AppModel<ISeat>>("Seat", SeatSchema);

export default Seat;
