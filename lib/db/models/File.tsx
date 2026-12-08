import mongoose, { Schema, Model } from "mongoose";

export interface IFile {
  originalName: string;
  fileName: string;
  url: string;
  path: string;
  mimeType: string;
  extension: string;
  size: number;
  alt?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FileSchema = new Schema<IFile>(
  {
    originalName: {
      type: String,
      required: true,
      trim: true,
    },

    fileName: {
      type: String,
      required: true,
      trim: true,
    },

    url: {
      type: String,
      required: true,
      trim: true,
    },

    path: {
      type: String,
      required: true,
      trim: true,
    },

    mimeType: {
      type: String,
      required: true,
    },

    extension: {
      type: String,
      required: true,
      lowercase: true,
    },

    size: {
      type: Number,
      required: true,
      min: 0,
    },

    alt: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const File: Model<IFile> =
  mongoose.models.File ||
  mongoose.model<IFile>("File", FileSchema);

export default File;