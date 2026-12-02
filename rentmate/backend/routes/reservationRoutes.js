
import express from "express";

import {
  getReservations,
  getCustomerReservations,
  createReservation,
  updateReservation,
  deleteReservation,
  cancelReservation
} from "../controllers/reservationController.js";
import { requireCustomer } from "../middleware/auth.js";

const router = express.Router();

router.get("/", getReservations);
router.get("/customer/:customerId", getCustomerReservations);
router.post("/cancel/:id", cancelReservation);
router.post("/", requireCustomer, createReservation);
router.put("/:id", updateReservation);
router.delete("/:id", deleteReservation);

export default router;
