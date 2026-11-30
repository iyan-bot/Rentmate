
import express from "express";

import {
  getDamageReports,
  createDamageReport,
  updateDamageReport,
  deleteDamageReport,
  getCustomerDamageReports
} from "../controllers/damageReportController.js";

const router = express.Router();

router.get("/", getDamageReports);
router.post("/", createDamageReport);
router.put("/:id", updateDamageReport);
router.delete("/:id", deleteDamageReport);
router.get("/customer/:customerId", getCustomerDamageReports);

export default router;
