import express from "express";

import {
  getRentals,
  getCustomerRentals,
  createRental,
  updateRental,
  deleteRental,
  requestEarlyReturn
} from "../controllers/rentalController.js";

const router = express.Router();

router.get("/", getRentals);
router.get("/customer/:customerId", getCustomerRentals);
router.post("/", createRental);
router.put("/:id/request-return", requestEarlyReturn);
router.put("/:id", updateRental);
router.delete("/:id", deleteRental);

export default router;