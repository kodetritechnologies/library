import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.DB_URL!);

export async function connectDB() {
  try {
    await client.connect();

    console.log("MongoDB connected successfully!");

    return client.db("library");
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
}