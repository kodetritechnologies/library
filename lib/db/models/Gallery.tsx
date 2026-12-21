import mongoose, { Schema, Types } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";
import type { AppModel } from "./paginate";

export interface IGallery {
  name: string;
  slug: string;
  type: string;
  category: string;
  image: string;
  icon?: string;
  items: Types.ObjectId[];
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const GallerySchema = new Schema<IGallery>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    type: {
      type: String,
      default: "image",
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      default: "Study Space",
      trim: true,
    },
    image: {
      type: String,
      required: true,
      trim: true,
    },
    icon: {
      type: String,
      default: "BookOpen",
      trim: true,
    },
    items: [
      {
        type: Schema.Types.ObjectId,
        ref: "File",
      },
    ],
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

GallerySchema.plugin(mongoosePaginate);

const Gallery: AppModel<IGallery> =
  (mongoose.models.Gallery as AppModel<IGallery>) ||
  mongoose.model<IGallery, AppModel<IGallery>>("Gallery", GallerySchema);

export default Gallery;
