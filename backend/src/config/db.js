import mongoose from "mongoose";

export const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  // Payments rely on transactions, which a standalone MongoDB server does not support.
  const { setName, msg } = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!setName && msg !== "isdbgrid") {
    throw new Error("MongoDB must run as a replica set (MongoDB Atlas already does)");
  }
  console.log("Connected to MongoDB");
};
