import mongoose, { Schema } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface ICategory {
  name: string;
  slug: string;
  type: "gallery" | "expense" | "review";
  description?: string;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    type: {
      type: String,
      enum: ["gallery", "expense", "review"],
      default: "gallery",
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

CategorySchema.plugin(mongoosePaginate);

if (mongoose.models.Category) {
  const enumVals = (mongoose.models.Category.schema.path("type") as { enumValues?: string[] })?.enumValues;
  if (enumVals && !enumVals.includes("review")) {
    delete mongoose.models.Category;
  }
}

const Category: AppModel<ICategory> =
  (mongoose.models.Category as AppModel<ICategory>) ||
  mongoose.model<ICategory, AppModel<ICategory>>("Category", CategorySchema);

export default Category;
