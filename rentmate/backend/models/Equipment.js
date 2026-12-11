import mongoose from "mongoose";

const equipmentSchema = new mongoose.Schema(
  {
    equipmentName: { type: String, required: true, trim: true },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: { type: String, required: true },
    description: { type: String, default: "" },
    pricePerDay: { type: Number, required: true, min: 0 },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
      validate: Number.isInteger
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
      validate: Number.isInteger
    },
    image: { type: String, default: "" },
    condition: {
      type: String,
      enum: ["New", "Good", "Fair", "Damaged"],
      default: "Good",
    },
    status: {
      type: String,
      enum: ["Available", "Unavailable"],
      default: "Available",
    },
  },
  { timestamps: true }
);

const Equipment = mongoose.model("Equipment", equipmentSchema);

export default Equipment;