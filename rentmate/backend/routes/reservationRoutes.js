import express from "express";

import {
  getReservations,
  getCustomerReservations,
  getOwnerReservations,
  createReservation,
  updateReservation,
  deleteReservation,
  cancelReservation,
  decideReservation
} from "../controllers/reservationController.js";

import {
  requireCustomer,
  requireAdmin,
  requireAuthenticated
} from "../middleware/auth.js";

const router = express.Router();

router.get("/", requireAdmin, getReservations);

router.get(
  "/customer/:customerId",
  requireCustomer,
  getCustomerReservations
);

router.get("/owner", requireCustomer, getOwnerReservations);

router.post("/", requireCustomer, createReservation);

router.put("/:id/cancel", requireCustomer, cancelReservation);

// Approve or reject a reservation
router.put("/:id/decision", requireAuthenticated, decideReservation);

// Update reservation, including pickup status
router.put("/:id", requireAdmin, updateReservation);

router.delete("/:id", requireAdmin, deleteReservation);

export default router;