
import Equipment from "../models/Equipment.js";
export const getEquipment = async (req, res) => {
  try {
    const equipment = await Equipment.find().sort({ createdAt: -1 });

    res.status(200).json(equipment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export const getEquipmentById = async (req, res) => {
  try {
    const equipment = await Equipment.findById(req.params.id);

    if (!equipment) {
      return res.status(404).json({ message: "Equipment not found" });
    }

    res.status(200).json(equipment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export const createEquipment = async (req, res) => {
  try {
    const {
      equipmentName,
      category,
      description,
      pricePerDay,
      quantity,
      condition
    } = req.body;

    const equipment = await Equipment.create({
      equipmentName,
      category,
      description,
      pricePerDay,
      quantity,
      availableQuantity: quantity,
      condition,
      status: "Available",
      ownerId: req.user.id
    });

    res.status(201).json({
      message: "Equipment added successfully",
      equipment
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
export const updateEquipment = async (req, res) => {
  try {
    const equipment = await Equipment.findById(req.params.id);

    if (!equipment) {
      return res.status(404).json({ message: "Equipment not found" });
    }

    if (String(equipment.ownerId) !== String(req.user.id)) {
      return res.status(403).json({
        message: "You can only edit your own equipment"
      });
    }

    const {
      equipmentName,
      category,
      description,
      pricePerDay,
      quantity,
      condition,
      status
    } = req.body;

    if (equipmentName !== undefined) equipment.equipmentName = equipmentName;
    if (category !== undefined) equipment.category = category;
    if (description !== undefined) equipment.description = description;
    if (pricePerDay !== undefined) equipment.pricePerDay = pricePerDay;
    if (quantity !== undefined) equipment.quantity = quantity;
    if (condition !== undefined) equipment.condition = condition;
    if (status !== undefined) equipment.status = status;

    await equipment.save();

    res.status(200).json({
      message: "Equipment updated successfully",
      equipment
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
  export const deleteEquipment = async (req, res) => {
  try {
    const equipment = await Equipment.findById(req.params.id);

    if (!equipment) {
      return res.status(404).json({ message: "Equipment not found" });
    }

    if (String(equipment.ownerId) !== String(req.user.id)) {
      return res.status(403).json({
        message: "You can only delete your own equipment"
      });
    }

    await equipment.deleteOne();

    res.status(200).json({
      message: "Equipment deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
