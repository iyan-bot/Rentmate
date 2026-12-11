import Reservation from "../models/Reservation.js";
import Equipment from "../models/Equipment.js";
import Rental from "../models/Rental.js";

const RENTED_STATUSES = ["Active", "Overdue"];

function getPeakReservationCount(reservations) {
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
    const startDate = new Date(req.body.startDate);
    const endDate = new Date(req.body.endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime())
      || startDate < today || endDate <= startDate) {
      return res.status(400).json({
        message: "Choose valid rental dates. The start date cannot be in the past."
      });
    }

    const equipment = await Equipment.findOne({
      _id: req.body.equipmentId,
      status: "Available",
      availableQuantity: { $gt: 0 }
    });
    if (!equipment) {
      return res.status(409).json({
        message: "This equipment is currently out of stock. Refresh the equipment list and try again."
      });
    }

    const totalDays = Math.ceil((endDate - startDate) / 86400000);
    const reservation = await Reservation.create({
      equipmentId: equipment._id,
      customerId: req.user?._id || req.user?.id,
      reservationDate: new Date(),
      startDate,
      endDate,
      totalDays,
      totalPrice: totalDays * equipment.pricePerDay,
      status: "Pending"
    });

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
    const userId = req.user?._id || req.user?.id;
    if (String(userId) !== String(req.params.customerId)) {
      return res.status(403).json({
        message: "You can only view your own reservations."
      });
    }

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
    if (req.body.status !== "Cancelled") {
      return res.status(400).json({
        message: "Only approved reservations can be cancelled from this route."
      });
    }

    const existingRental = await Rental.exists({
      reservationId: req.params.id
    });
    if (existingRental) {
      return res.status(409).json({
        message: "A checked-out reservation cannot be cancelled."
      });
    }

    const reservation = await Reservation.findOneAndUpdate(
      { _id: req.params.id, status: "Approved" },
      { $set: { status: "Cancelled" } },
      { new: true, runValidators: true }
    );

    if (!reservation) {
      return res.status(409).json({
        message: "Reservation not found or no longer eligible for cancellation."
      });
    }

    res.status(200).json(reservation);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteReservation = async (req, res) => {
  try {
    const existingRental = await Rental.exists({
      reservationId: req.params.id
    });
    if (existingRental) {
      return res.status(409).json({
        message: "A reservation with a rental record cannot be deleted."
      });
    }

    const reservation = await Reservation.findOneAndDelete({
      _id: req.params.id,
      status: { $in: ["Pending", "Approved"] }
    });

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
    const customerId = req.user?._id || req.user?.id;
    const reservation = await Reservation.findOne({
      _id: req.params.id,
      customerId,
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

export const decideReservation = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid reservation status."
      });
    }

    const currentReservation = await Reservation.findOne({
      _id: req.params.id,
      status: "Pending"
    });

    if (!currentReservation) {
      return res.status(409).json({
        message: "Reservation not found or already processed."
      });
    }

    const userId = req.user?._id || req.user?.id;
    const isAdmin = req.user?.role === "Admin";
    const isEquipmentOwner = !isAdmin && await Equipment.exists({
      _id: currentReservation.equipmentId,
      ownerId: userId
    });

    if (!isAdmin && !isEquipmentOwner) {
      return res.status(403).json({
        message: "Only admins or the equipment owner can process this reservation."
      });
    }

    if (status === "Approved") {
      const equipment = await Equipment.findById(currentReservation.equipmentId);
      if (!equipment || equipment.status !== "Available") {
        return res.status(409).json({
          message: "This equipment is currently unavailable."
        });
      }

      const [currentlyRented, approvedReservations] = await Promise.all([
        Rental.countDocuments({
          equipmentId: equipment._id,
          status: { $in: RENTED_STATUSES }
        }),
        Reservation.find({
          equipmentId: equipment._id,
          status: "Approved",
          startDate: { $lt: currentReservation.endDate },
          endDate: { $gt: currentReservation.startDate }
        }).select("startDate endDate")
      ]);
      const peakApprovedReservations = getPeakReservationCount([
        ...approvedReservations,
        currentReservation
      ]);

      if (currentlyRented + peakApprovedReservations > equipment.quantity) {
        return res.status(409).json({
          message: "There is not enough equipment available for these reservation dates."
        });
      }
    }

    const reservation = await Reservation.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "Pending"
      },
      {
        $set: { status }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!reservation) {
      return res.status(409).json({
        message: "Reservation not found or already processed."
      });
    }

    res.status(200).json({
      message: `Reservation ${status.toLowerCase()} successfully.`,
      reservation
    });

  } catch (error) {
    res.status(400).json({
      message: error.message
    });
  }
};