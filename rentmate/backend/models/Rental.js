
import mongoose from "mongoose";

const rentalSchema = new mongoose.Schema(
  {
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
    reservationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Reservation",
      default: null
    },
    checkOutDate: {
      type: Date,
      required: true
    },
    dueDate: {
      type: Date,
      required: true
    },
    actualReturnDate: {
      type: Date,
      default: null
    },
    rentalDays: {
      type: Number,
      required: true,
      min: 1
    },
    pricePerDay: {
      type: Number,
      required: true,
      min: 0
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    lateFee: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: ["Active", "Returned", "Overdue", "Cancelled"],
      default: "Active"
    },
    returnRequested: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

const Rental = mongoose.model("Rental", rentalSchema);


export default Rental;
