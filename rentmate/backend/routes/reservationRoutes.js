import express from "express";

import {
  getReservations,
  getCustomerReservations,
  getOwnerReservations,
  createReservation,
  updateReservation,
  deleteReservation,
  cancelReservation
} from "../controllers/reservationController.js";

import { requireCustomer } from "../middleware/auth.js";

const router = express.Router();

router.get("/", getReservations);
router.get("/customer/:customerId", requireCustomer, getCustomerReservations);
router.get("/owner", requireCustomer, getOwnerReservations);

router.post("/", requireCustomer, createReservation);

router.put("/:id/cancel", requireCustomer, cancelReservation);
router.put("/:id", requireCustomer, updateReservation);

router.delete("/:id", deleteReservation);

export default router;