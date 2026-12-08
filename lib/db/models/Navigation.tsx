import mongoose, { Schema, Model } from "mongoose";

export interface INavigation {
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

const NavigationSchema = new Schema<INavigation>(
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
  },
  {
    timestamps: true,
  }
);

const Navigation: Model<INavigation> =
  mongoose.models.Navigation ||
  mongoose.model<INavigation>("Navigation", NavigationSchema);

export default Navigation;