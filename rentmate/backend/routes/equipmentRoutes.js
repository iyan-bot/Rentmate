import express from "express";
import {
  getEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
} from "../controllers/equipmentController.js";
import { requireAdmin } from "../middleware/auth.js";

const router = express.Router();

router.get("/", getEquipment);
router.get("/:id", getEquipmentById);

router.post("/", requireAdmin, createEquipment);
router.put("/:id", requireAdmin, updateEquipment);
router.delete("/:id", requireAdmin, deleteEquipment);

export default router;