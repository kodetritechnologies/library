import bcrypt from "bcryptjs";
import dbConnect from "./db/dbConnect";
import Admin from "./db/models/Admin";
import Plan from "./db/models/Plan";
import Facility from "./db/models/Facility";
import Gallery from "./db/models/Gallery";
import Testimonial from "./db/models/Testimonial";
import Seat from "./db/models/Seat";

declare global {
  var _seedPromise: Promise<void> | null | undefined;
  var _seedDone: boolean | undefined;
}

export async function ensureSeeded() {
  if (global._seedDone) return;
  if (global._seedPromise) return global._seedPromise;

  global._seedPromise = (async () => {
    await dbConnect();

    const [adminExists, planCount, facilityCount, galleryCount, reviewCount, seatCount] =
      await Promise.all([
        Admin.findOne({ email: "admin@apnaabhyasindore.com", deletedAt: null })
          .select("_id")
          .lean(),
        Plan.countDocuments({ deletedAt: null }),
        Facility.countDocuments({ deletedAt: null }),
        Gallery.countDocuments({ deletedAt: null }),
        Testimonial.countDocuments({ deletedAt: null }),
        Seat.countDocuments({ deletedAt: null }),
      ]);

    const tasks: Promise<unknown>[] = [];

    if (!adminExists) {
      const seedPassword =
        process.env.SEED_ADMIN_PASSWORD?.trim() ||
        (process.env.NODE_ENV === "production" ? "" : "Admin@123");
      if (seedPassword) {
        const hash = await bcrypt.hash(seedPassword, 10);
        tasks.push(
          Admin.findOneAndUpdate(
            { email: "admin@apnaabhyasindore.com" },
            {
              key: "primary-admin",
              name: "Apna Abhyas Admin",
              email: "admin@apnaabhyasindore.com",
              password: hash,
              role: "admin",
              deletedAt: null,
            },
            { upsert: true }
          )
        );
      } else {
        console.warn(
          "SEED: Skipping default admin creation in production because SEED_ADMIN_PASSWORD is not set."
        );
      }
    }
  if (planCount === 0) {
    await Plan.insertMany([
      {
        name: "6 Hours Plan",
        slug: "6-hours-plan",
        duration: "6 Hours / Day",
        price: 600,
        billingPeriod: "Monthly",
        description: "A flexible choice for focused daily study.",
        icon: "Clock",
        features: [
          "6 hours of study access",
          "AC environment",
          "High-speed Wi-Fi",
          "Comfortable seating",
        ],
        isBestValue: false,
        isActive: true,
      },
      {
        name: "12 Hours Plan",
        slug: "12-hours-plan",
        duration: "12 Hours / Day",
        price: 900,
        billingPeriod: "Monthly",
        description: "More time to prepare and achieve your goals.",
        icon: "Sun",
        features: [
          "12 hours of study access",
          "AC environment",
          "High-speed Wi-Fi",
          "Comfortable seating",
        ],
        isBestValue: false,
        isActive: true,
      },
      {
        name: "Full Day Plan",
        slug: "full-day-plan",
        duration: "24 Hours / Day",
        price: 1200,
        billingPeriod: "Monthly",
        description: "Make the most of your study routine.",
        icon: "CalendarDays",
        features: [
          "Full day study access",
          "AC environment",
          "High-speed Wi-Fi",
          "Comfortable seating",
        ],
        isBestValue: true,
        isActive: true,
      },
      {
        name: "Premium Seat",
        slug: "premium-seat",
        duration: "24x7 Reserved",
        price: 1500,
        billingPeriod: "Monthly",
        description: "Explore our premium membership option.",
        icon: "Crown",
        features: [
          "Premium reserved seating",
          "AC environment",
          "High-speed Wi-Fi",
          "Comfortable seating",
        ],
        isBestValue: false,
        isActive: true,
      },
    ]);
  }

  if (facilityCount === 0) {
    await Facility.insertMany([
      {
        name: "24x7 Access",
        slug: "24x7-access",
        description: "Study anytime, day or night",
        icon: "Clock",
        isActive: true,
      },
      {
        name: "AC Environment",
        slug: "ac-environment",
        description: "Stay cool and focused in all seasons",
        icon: "Snowflake",
        isActive: true,
      },
      {
        name: "High-Speed Wi-Fi",
        slug: "high-speed-wifi",
        description: "Connect and learn without limits",
        icon: "Wifi",
        isActive: true,
      },
      {
        name: "Comfortable Seating",
        slug: "comfortable-seating",
        description: "Ergonomic seating for long study hours",
        icon: "Armchair",
        isActive: true,
      },
      {
        name: "Vast Collection",
        slug: "vast-collection",
        description: "Access to a wide range of books and resources",
        icon: "BookOpen",
        isActive: true,
      },
      {
        name: "Peaceful Atmosphere",
        slug: "peaceful-atmosphere",
        description: "A distraction-free environment",
        icon: "VolumeX",
        isActive: true,
      },
      {
        name: "Power Backup",
        slug: "power-backup",
        description: "Uninterrupted study with backup power",
        icon: "Plug",
        isActive: true,
      },
      {
        name: "Student Friendly",
        slug: "student-friendly",
        description: "A supportive community of fellow learners",
        icon: "Users",
        isActive: true,
      },
    ]);
  }

  if (galleryCount === 0) {
    await Gallery.insertMany([
      {
        name: "Study Hall",
        slug: "study-hall",
        type: "image",
        category: "Study Space",
        image: "/images/gallery/study-hall.webp",
        icon: "Users",
        isActive: true,
      },
      {
        name: "Lounge Area",
        slug: "lounge-area",
        type: "image",
        category: "Seating",
        image: "/images/gallery/lounge-area.webp",
        icon: "Armchair",
        isActive: true,
      },
      {
        name: "Reading Room",
        slug: "reading-room",
        type: "image",
        category: "Reading",
        image: "/images/gallery/reading-room.webp",
        icon: "BookOpen",
        isActive: true,
      },
      {
        name: "Study Area",
        slug: "study-area",
        type: "image",
        category: "Study Space",
        image: "/images/gallery/study-area.webp",
        icon: "Armchair",
        isActive: true,
      },
      {
        name: "Library Entrance",
        slug: "library-entrance",
        type: "image",
        category: "Library",
        image: "/images/gallery/library-entrance.webp",
        icon: "Landmark",
        isActive: true,
      },
      {
        name: "Book Collection",
        slug: "book-collection",
        type: "image",
        category: "Reading",
        image: "/images/gallery/book-collection.webp",
        icon: "BookOpen",
        isActive: true,
      },
    ]);
  }

  if (reviewCount === 0) {
    await Testimonial.insertMany([
      {
        name: "Ankit Sharma",
        role: "MPPSC Aspirant",
        rating: 5,
        message:
          "Apna Abhyas Indore offers a remarkably peaceful environment. One of the best study spaces in Indore!",
        status: "approved",
        isActive: true,
      },
      {
        name: "Rahul Verma",
        role: "Competitive Exam Student",
        rating: 5,
        message:
          "The atmosphere here is excellent. Comfortable seating and a calm environment make it easy to stay focused.",
        status: "approved",
        isActive: true,
      },
      {
        name: "Priya Sharma",
        role: "College Student",
        rating: 5,
        message:
          "The library setup is very impressive. Air conditioning, fast Wi-Fi, and individual desks make studying truly comfortable.",
        status: "approved",
        isActive: true,
      },
      {
        name: "Amit Patel",
        role: "UPSC Aspirant",
        rating: 4,
        message:
          "A peaceful place to study with reliable facilities and a comfortable setting for long preparation sessions.",
        status: "approved",
        isActive: true,
      },
      {
        name: "Neha Jain",
        role: "CA Student",
        rating: 5,
        message:
          "I really appreciate the disciplined environment here. Having a dedicated personal desk greatly improves concentration.",
        status: "approved",
        isActive: true,
      },
      {
        name: "Vikas Singh",
        role: "Government Exam Aspirant",
        rating: 4,
        message:
          "A well-maintained study space with practical amenities. Overall, my experience here has been very positive.",
        status: "approved",
        isActive: true,
      },
    ]);
  }

    if (seatCount === 0) {
    const defaultSeats = [
      ...Array.from({ length: 12 }, (_, i) => ({
        seatNumber: `S-${String(i + 1).padStart(2, "0")}`,
        room: "Main Study Hall",
        type: "Regular" as const,
        isActive: true,
      })),
      ...Array.from({ length: 8 }, (_, i) => ({
        seatNumber: `P-${String(i + 1).padStart(2, "0")}`,
        room: "Premium AC Cabin",
        type: "Premium" as const,
        isActive: true,
      })),
    ];
    tasks.push(Seat.insertMany(defaultSeats));
  }

  await Promise.all(tasks);
    global._seedDone = true;
  })().catch((err) => {
    global._seedPromise = null;
    throw err;
  });

  return global._seedPromise;
}
