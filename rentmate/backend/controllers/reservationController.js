
import Reservation from "../models/Reservation.js";
import Rental from "../models/Rental.js";
import Equipment from "../models/Equipment.js";

const hasAvailableStock = async (equipment, startDate, endDate) => {
  const overlappingReservations = await Reservation.find({
    equipmentId: equipment._id,
    status: "Approved",
    startDate: { $lt: endDate },
    endDate: { $gt: startDate }
  });
  const overlappingRentals = await Rental.find({
    equipmentId: equipment._id,
    status: { $in: ["Active", "Overdue"] },
    reservationId: null,
    checkOutDate: { $lt: endDate },
    dueDate: { $gt: startDate }
  });

  const events = [];

  for (const reservation of overlappingReservations) {
    events.push(
      { date: new Date(reservation.startDate), change: 1 },
      { date: new Date(reservation.endDate), change: -1 }
    );
  }

  for (const rental of overlappingRentals) {
    events.push(
      { date: new Date(rental.checkOutDate), change: 1 },
      { date: new Date(rental.dueDate), change: -1 }
    );
  }

  // Process end dates before start dates when dates are equal.
  events.sort((a, b) => a.date - b.date || a.change - b.change);

  let occupied = 0;
  let maximumOccupied = 0;

  for (const event of events) {
    occupied += event.change;
    maximumOccupied = Math.max(maximumOccupied, occupied);
  }

  return maximumOccupied < Number(equipment.quantity);
};


// Get all reservations
export const getReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find()
      .populate("customerId", "firstName lastName email")
      .populate("equipmentId", "equipmentName pricePerDay")
      .sort({ createdAt: -1 });

    res.status(200).json(reservations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// Create reservation
export const createReservation = async (req, res) => {
  try {
    const { equipmentId, startDate, endDate } = req.body;

    if (!equipmentId || !startDate || !endDate) {
      return res.status(400).json({
        message: "Please provide equipment and rental dates."
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      return res.status(400).json({
        message: "Please provide valid rental dates."
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (start < today) {
      return res.status(400).json({
        message: "Rental start date cannot be in the past."
      });
    }

    if (end <= start) {
      return res.status(400).json({
        message: "End date must be later than the start date."
      });
    }

    // Find equipment without checking its current stock.
    // It may become available on the requested dates.
    const equipment = await Equipment.findById(equipmentId);
    if (!equipment) {
      return res.status(404).json({
        message: "Equipment not found."
      });
    }

    if (String(equipment.ownerId) === String(req.user.id)) {
      return res.status(403).json({
        message: "You cannot rent your own equipment."
      });
    }

    if (!equipment) {
      return res.status(404).json({
        message: "Equipment not found."
      });
    }

    // Check availability for the requested dates
    const available = await hasAvailableStock(
      equipment,
      start,
      end
    );

    if (!available) {
      return res.status(400).json({
        message: "This equipment is already reserved or rented for the selected dates."
      });
    }

    const totalDays = Math.ceil(
      (end - start) / (1000 * 60 * 60 * 24)
    );

    const totalPrice = totalDays * Number(equipment.pricePerDay);

    const reservation = await Reservation.create({
      ...req.body,
      totalDays,
      totalPrice,
      status: "Pending"
    });

    res.status(201).json({
      message: "Reservation created successfully.",
      reservation
    });

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};


// Get reservations for a specific customer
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


// Approve or reject reservation
export const updateReservation = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid reservation status."
      });
    }

    const reservation = await Reservation.findOne({
      _id: req.params.id,
      status: "Pending"
    });

    if (!reservation) {
      return res.status(404).json({
        message: "Reservation not found or already processed."
      });
    }

    if (status === "Approved") {
      const equipment = await Equipment.findById(
        reservation.equipmentId
      );

      if (!equipment) {
        return res.status(404).json({
          message: "Equipment not found."
        });
      }

      // Check availability again before approval
      const available = await hasAvailableStock(
        equipment,
        reservation.startDate,
        reservation.endDate
      );

      if (!available) {
        return res.status(400).json({
          message: "Equipment is already reserved or rented for these dates."
        });
      }
    }

    // Approval does not deduct stock or create a rental.
    reservation.status = status;
    await reservation.save();

    res.status(200).json({
      message: status === "Approved"
        ? "Reservation approved successfully. Equipment stock has not been deducted yet."
        : "Reservation rejected successfully.",
      reservation
    });

  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};


// Delete reservation
export const deleteReservation = async (req, res) => {
  try {
    const reservation = await Reservation.findByIdAndDelete(
      req.params.id
    );

    if (!reservation) {
      return res.status(404).json({
        message: "Reservation not found."
      });
    }

    res.status(200).json({
      message: "Reservation deleted successfully."
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// Cancel pending reservation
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
