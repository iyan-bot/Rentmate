import express from "express";
import {
  getEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment
} from "../controllers/equipmentController.js";
import { requireCustomer } from "../middleware/auth.js";

const router = express.Router();

router.get("/", getEquipment);
router.get("/:id", getEquipmentById);
router.put("/:id", requireCustomer, updateEquipment);
router.delete("/:id", requireCustomer, deleteEquipment);
router.post("/", requireCustomer, createEquipment);

export default router;
