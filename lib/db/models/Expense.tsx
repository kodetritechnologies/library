import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface IExpense {
  title: string;
  category: string;
  amount: number;
  date: string;
  paymentMode: "Cash" | "UPI" | "Bank" | "Online";
  note?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      default: "Other",
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    date: {
      type: String,
      required: true,
    },
    paymentMode: {
      type: String,
      enum: ["Cash", "UPI", "Bank", "Online"],
      default: "Cash",
    },
    note: {
      type: String,
      trim: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

ExpenseSchema.plugin(mongoosePaginate);

const Expense: AppModel<IExpense> =
  (mongoose.models.Expense as AppModel<IExpense>) ||
  mongoose.model<IExpense, AppModel<IExpense>>("Expense", ExpenseSchema);

export default Expense;
