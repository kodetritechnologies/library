import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface IAttendance {
  customerId?: string;
  customerName: string;
  customerEmail: string;
  seatNumber?: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  status: "present" | "expired_alert";
  note?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    customerId: { type: String, trim: true },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    seatNumber: { type: String, trim: true, uppercase: true },
    date: { type: String, required: true },
    checkInTime: { type: String, required: true },
    checkOutTime: { type: String, trim: true },
    status: {
      type: String,
      enum: ["present", "expired_alert"],
      default: "present",
    },
    note: { type: String, trim: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

AttendanceSchema.plugin(mongoosePaginate);

const Attendance: AppModel<IAttendance> =
  (mongoose.models.Attendance as AppModel<IAttendance>) ||
  mongoose.model<IAttendance, AppModel<IAttendance>>("Attendance", AttendanceSchema);

export default Attendance;
