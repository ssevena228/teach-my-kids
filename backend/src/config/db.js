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
    const connection = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    await seedSubjectsOnFirstInstall(connection);
    await seedClassesOnFirstInstall(connection);
    console.log(`MongoDB connected: ${connection.connection.host}`);
    return true;
  } catch (error) {
    console.error(`MongoDB unavailable: ${error.message}`);
    return false;
  }
};

export { connectDB };
