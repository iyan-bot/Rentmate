
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";

import equipmentRoutes from "./routes/equipmentRoutes.js";
import reservationRoutes from "./routes/reservationRoutes.js";
import rentalRoutes from "./routes/rentalRoutes.js";
import damageReportRoutes from "./routes/damageReportRoutes.js";
import userRoutes from "./routes/userRoutes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "8mb" }));
app.use("/api/users", userRoutes);

// API Routes
app.use("/api/equipment", equipmentRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/rentals", rentalRoutes);
app.use("/api/damage-reports", damageReportRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "RentMate Backend API is running!"
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server failed to start:", error.message);
    process.exit(1);
  }
};

startServer();
