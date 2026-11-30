
import express from "express";

import {
  getReservations,
  getCustomerReservations,
  createReservation,
  updateReservation,
  deleteReservation,
  cancelReservation
} from "../controllers/reservationController.js";

const router = express.Router();

router.get("/", getReservations);
router.get("/customer/:customerId", getCustomerReservations);
router.post("/cancel/:id", cancelReservation);
router.post("/", createReservation);
router.put("/:id", updateReservation);
router.delete("/:id", deleteReservation);

export default router;
