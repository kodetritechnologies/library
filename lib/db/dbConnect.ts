import mongoose from "mongoose";

declare global {
  var _mongooseConn: Promise<typeof mongoose> | null | undefined;
}

export default async function dbConnect(): Promise<typeof mongoose> {
  const uri = process.env.DB_URL;
  if (!uri) {
    throw new Error("DB_URL environment variable is not defined");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (!global._mongooseConn) {
    global._mongooseConn = mongoose
      .connect(uri, {
        dbName: "library",
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      })
      .then((m) => m)
      .catch((err) => {
        global._mongooseConn = null;
        throw err;
      });
  }

  return global._mongooseConn;
}
