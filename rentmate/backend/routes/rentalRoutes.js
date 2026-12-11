import express from "express";

import {
  getRentals,
  getCustomerRentals,
  createRental,
  updateRental,
  deleteRental,
  requestEarlyReturn
} from "../controllers/rentalController.js";
import {
  requireAuthenticated,
  requireCustomer
} from "../middleware/auth.js";

const router = express.Router();

router.get("/", requireAuthenticated, getRentals);
router.get("/customer/:customerId", requireCustomer, getCustomerRentals);
router.post("/", requireAuthenticated, createRental);
router.put(
  "/:id/request-return",
  requireCustomer,
  requestEarlyReturn
);
router.put("/:id", requireAuthenticated, updateRental);
router.delete("/:id", requireAuthenticated, deleteRental);

export default router;