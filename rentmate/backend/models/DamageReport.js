
import mongoose from "mongoose";

const damageReportSchema = new mongoose.Schema(
  {
    rentalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Rental",
      required: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    equipmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Equipment",
      required: true
    },
    damageDescription: {
      type: String,
      required: true
    },
    damagePhotos: {
      type: [String],
      default: []
    },
    severity: {
      type: String,
      enum: ["Minor", "Moderate", "Major"],
      default: "Minor"
    },
    repairCost: {
      type: Number,
      default: 0,
      min: 0
    },
    reportDate: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ["Pending", "Under Review", "Resolved", "Rejected"],
      default: "Pending"
    }
  },
  { timestamps: true }
);

const DamageReport = mongoose.model("DamageReport", damageReportSchema);

export default DamageReport;
