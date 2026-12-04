import Reservation from "../models/Reservation.js";
import Equipment from "../models/Equipment.js";

export const getReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find()
      .populate("customerId", "firstName lastName email")
      .populate({
        path: "equipmentId",
        select: "equipmentName pricePerDay ownerId",
        populate: {
          path: "ownerId",
          select: "firstName lastName"
        }
      })
      .sort({ createdAt: -1 });

    res.status(200).json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createReservation = async (req, res) => {
  try {
    const reservation = await Reservation.create(req.body);

    res.status(201).json({
      message: "Reservation created successfully",
      reservation
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getCustomerReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({
      customerId: req.params.customerId
    })
      .populate("equipmentId", "equipmentName pricePerDay")
      .sort({ createdAt: -1 });

    res.status(200).json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getOwnerReservations = async (req, res) => {
  try {
    // Assumes requireCustomer sets the logged-in user on req.user
    const ownerId = req.user?._id || req.user?.id;

    if (!ownerId) {
      return res.status(401).json({
        message: "Unable to identify the logged-in user."
      });
    }

    const equipment = await Equipment.find({ ownerId }).select("_id");
    const equipmentIds = equipment.map((item) => item._id);

    const reservations = await Reservation.find({
      equipmentId: { $in: equipmentIds }
    })
      .populate("customerId", "firstName lastName email")
      .populate("equipmentId", "equipmentName pricePerDay ownerId")
      .sort({ createdAt: -1 });

    return res.status(200).json(reservations);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateReservation = async (req, res) => {
  try {
    const reservation = await Reservation.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!reservation) {
      return res.status(404).json({
        message: "Reservation not found"
      });
    }

    res.status(200).json(reservation);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteReservation = async (req, res) => {
  try {
    const reservation = await Reservation.findByIdAndDelete(req.params.id);

    if (!reservation) {
      return res.status(404).json({
        message: "Reservation not found"
      });
    }

    res.status(200).json({
      message: "Reservation deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const cancelReservation = async (req, res) => {
  try {
    const reservation = await Reservation.findOne({
      _id: req.params.id,
      customerId: req.body.customerId,
      status: "Pending"
    });

    if (!reservation) {
      return res.status(404).json({
        message: "Reservation not found or can no longer be cancelled."
      });
    }

    reservation.status = "Cancelled";
    await reservation.save();

    res.status(200).json({
      message: "Reservation cancelled successfully.",
      reservation
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};