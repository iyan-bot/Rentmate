import Equipment from "../models/Equipment.js";
import Rental from "../models/Rental.js";
import Reservation from "../models/Reservation.js";

const EQUIPMENT_CATEGORIES = ["Camera", "Drone", "Lenses", "Lighting", "Accessories", "Audio", "Other"];
const RENTED_STATUSES = ["Active", "Overdue"];

function getPeakApprovedReservations(reservations) {
  const events = [];

  for (const reservation of reservations) {
    const start = new Date(reservation.startDate).getTime();
    const end = new Date(reservation.endDate).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    events.push({ date: start, change: 1 });
    events.push({ date: end, change: -1 });
  }

  events.sort((left, right) => left.date - right.date || left.change - right.change);

  let concurrent = 0;
  let peak = 0;
  for (const event of events) {
    concurrent += event.change;
    peak = Math.max(peak, concurrent);
  }
  return peak;
}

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
    const totalQuantity = Number(quantity);
    const dailyPrice = Number(pricePerDay);

    if (!Number.isInteger(totalQuantity) || totalQuantity < 1) {
      return res.status(400).json({
        message: "Quantity must be a positive whole number."
      });
    }
    if (!EQUIPMENT_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Select a valid equipment category." });
    }
    if (!Number.isFinite(dailyPrice) || dailyPrice < 0) {
      return res.status(400).json({ message: "Enter a valid daily rental price." });
    }

    const equipment = await Equipment.create({
      equipmentName: String(equipmentName || "").trim(),
      category,
      pricePerDay: dailyPrice,
      quantity: totalQuantity,
      availableQuantity: totalQuantity,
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
    const updates = {};

    if (equipmentName !== undefined) {
      const name = String(equipmentName).trim();
      if (!name) return res.status(400).json({ message: "Equipment name is required." });
      updates.equipmentName = name;
    }
    if (category !== undefined) {
      if (!EQUIPMENT_CATEGORIES.includes(category) && category !== equipment.category) {
        return res.status(400).json({ message: "Select a valid equipment category." });
      }
      updates.category = category;
    }
    if (description !== undefined) updates.description = description;
    if (pricePerDay !== undefined) {
      const dailyPrice = Number(pricePerDay);
      if (!Number.isFinite(dailyPrice) || dailyPrice < 0) {
        return res.status(400).json({ message: "Enter a valid daily rental price." });
      }
      updates.pricePerDay = dailyPrice;
    }
    if (condition !== undefined) updates.condition = condition;
    if (status !== undefined) updates.status = status;
    if (image !== undefined) updates.image = image;

    const newQuantity = quantity === undefined ? equipment.quantity : Number(quantity);
    if (!Number.isInteger(newQuantity) || newQuantity < 1) {
      return res.status(400).json({
        message: "Quantity must be a positive whole number."
      });
    }

    if (newQuantity !== equipment.quantity) {
      const currentlyRented = await Rental.countDocuments({
        equipmentId: equipment._id,
        status: { $in: RENTED_STATUSES }
      });
      const approvedReservations = await Reservation.find({
        equipmentId: equipment._id,
        status: "Approved"
      }).select("startDate endDate");
      const peakApprovedReservations = getPeakApprovedReservations(approvedReservations);
      const minimumQuantity = currentlyRented + peakApprovedReservations;

      if (newQuantity < minimumQuantity) {
        return res.status(409).json({
          message: `Total quantity cannot be lower than ${minimumQuantity}; active rentals and approved reservations require that stock.`
        });
      }

      updates.quantity = newQuantity;
      updates.availableQuantity = newQuantity - currentlyRented;

      const manuallyUnavailable = equipment.status === "Unavailable"
        && equipment.availableQuantity > 0;
      if (updates.availableQuantity === 0) {
        updates.status = "Unavailable";
      } else if (!manuallyUnavailable && status === undefined) {
        updates.status = "Available";
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No equipment changes were provided." });
    }

    let updatedEquipment;
    if (newQuantity !== equipment.quantity) {
      updatedEquipment = await Equipment.findOneAndUpdate(
        {
          _id: equipment._id,
          quantity: equipment.quantity,
          availableQuantity: equipment.availableQuantity
        },
        { $set: updates },
        { new: true, runValidators: true }
      );
      if (!updatedEquipment) {
        return res.status(409).json({
          message: "Inventory changed while saving. Refresh the equipment and try again."
        });
      }
    } else {
      updatedEquipment = await Equipment.findByIdAndUpdate(
        equipment._id,
        { $set: updates },
        { new: true, runValidators: true }
      );
    }

    res.status(200).json({
      message: "Equipment updated successfully",
      equipment: updatedEquipment,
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
