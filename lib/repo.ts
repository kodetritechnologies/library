import dbConnect from "./db/dbConnect";
import { ensureSeeded } from "./seed";
import Customer from "./db/models/Customer";
import Contact from "./db/models/Contact";
import Booking from "./db/models/Booking";
import Testimonial from "./db/models/Testimonial";
import Plan from "./db/models/Plan";
import Facility from "./db/models/Facility";
import Gallery from "./db/models/Gallery";
import Seat from "./db/models/Seat";

type RepoKind =
  | "customers"
  | "enquiries"
  | "bookings"
  | "reviews"
  | "plans"
  | "facilities"
  | "gallery"
  | "seats";

export const repo = {
  async count(kind: RepoKind, filter: Record<string, unknown> = {}): Promise<number> {
    await dbConnect();
    await ensureSeeded();

    const normalized: Record<string, unknown> = { deletedAt: null, ...filter };
    if ("enabled" in normalized) {
      normalized.isActive = normalized.enabled;
      delete normalized.enabled;
    }

    switch (kind) {
      case "customers":
        return Customer.countDocuments(normalized);
      case "enquiries":
        return Contact.countDocuments(normalized);
      case "bookings":
        return Booking.countDocuments(normalized);
      case "reviews":
        return Testimonial.countDocuments(normalized);
      case "plans":
        return Plan.countDocuments(normalized);
      case "facilities":
        return Facility.countDocuments(normalized);
      case "gallery":
        return Gallery.countDocuments(normalized);
      case "seats":
        return Seat.countDocuments(normalized);
      default:
        return 0;
    }
  },
};
