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
      pricePerDay,
      quantity = 1,
      image = "",
    } = req.body;

    const equipment = await Equipment.create({
      equipmentName,
      category,
      pricePerDay: Number(pricePerDay),
      quantity: Number(quantity),
      availableQuantity: Number(quantity),
      image,
      ownerId: req.user.id,
      condition: "Good",
      status: "Available",
    });

    res.status(201).json({
      message: "Equipment added successfully",
      equipment,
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
        message: "You can only edit your own equipment",
      });
    }

    const {
      equipmentName,
      category,
      description,
      pricePerDay,
      quantity,
      condition,
      status,
      image,
    } = req.body;

    if (equipmentName !== undefined) equipment.equipmentName = equipmentName;
    if (category !== undefined) equipment.category = category;
    if (description !== undefined) equipment.description = description;
    if (pricePerDay !== undefined) equipment.pricePerDay = pricePerDay;

    if (quantity !== undefined) {
      const difference = Number(quantity) - equipment.quantity;
      equipment.quantity = Number(quantity);
      equipment.availableQuantity = Math.max(
        0,
        equipment.availableQuantity + difference
      );
    }

    if (condition !== undefined) equipment.condition = condition;
    if (status !== undefined) equipment.status = status;
    if (image !== undefined) equipment.image = image;

    await equipment.save();

    res.status(200).json({
      message: "Equipment updated successfully",
      equipment,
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
        message: "You can only delete your own equipment",
      });
    }

    await equipment.deleteOne();

    res.status(200).json({ message: "Equipment deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};