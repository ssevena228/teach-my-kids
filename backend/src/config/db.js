import mongoose from "mongoose";
import { env } from "./env.js";
import { seedSubjectsOnFirstInstall } from "../models/subject.model.js";
import { seedClassesOnFirstInstall } from "../models/academic-class.model.js";

const connectDB = async () => {
  if (!env.mongoUri) {
    console.warn("MongoDB is not configured; data features are unavailable.");
    return false;
  }

  try {
    const mongooseInstance = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    const { connection } = mongooseInstance;
    await seedSubjectsOnFirstInstall(connection);
    await seedClassesOnFirstInstall(connection);
    console.log(`MongoDB connected: ${connection.host}`);
    return true;
  } catch (error) {
    console.error(`MongoDB unavailable: ${error.message}`);
    return false;
  }
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
};

export { connectDB, disconnectDB };
