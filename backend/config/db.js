// config/db.js
const mongoose = require("mongoose");
const AppConfig = require("./AppConfig");

// Set strictQuery explicitly to suppress the warning
//mongoose.set('strictQuery', true);

const connectDB = async () => {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(AppConfig.load().mongoUri, { serverSelectionTimeoutMS: 10000 });
    console.log("MongoDB connected successfully");
  } catch (error) {
    throw new Error('Database connection unavailable.');
  }
};

module.exports = connectDB;
