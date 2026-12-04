import Rental from "../models/Rental.js";
import Equipment from "../models/Equipment.js";
import Reservation from "../models/Reservation.js";

// Get all rentals
export const getRentals = async (req, res) => {
  try {
    const rentals = await Rental.find()
      .populate({
        path: "equipmentId",
        populate: {
          path: "ownerId",
          select: "firstName lastName"
        }
      })
      .populate("customerId", "firstName lastName");

    res.status(200).json(rentals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get rentals for a specific customer
export const getCustomerRentals = async (req, res) => {
  try {
    const rentals = await Rental.find({
      customerId: req.params.customerId
    })
      .populate("customerId", "firstName lastName")
      .populate("equipmentId", "equipmentName")
      .sort({ createdAt: -1 });

    res.status(200).json(rentals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create manual rental or check out an approved reservation
export const createRental = async (req, res) => {
  let equipmentId = null;
  let stockDeducted = false;

  try {
    let rentalData;

    // Check out from an approved reservation
    if (req.body.reservationId) {
      const reservation = await Reservation.findOne({
        _id: req.body.reservationId,
        status: "Approved"
      });

      if (!reservation) {
        return res.status(400).json({
          message: "Reservation is not approved or does not exist."
        });
      }

      // Prevent duplicate checkouts
      const existingRental = await Rental.findOne({
        reservationId: reservation._id
      });

      if (existingRental) {
        return res.status(409).json({
          message: "This reservation has already been checked out."
        });
      }

      // Check whether the reservation start date has arrived
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const startDate = new Date(reservation.startDate);
      startDate.setHours(0, 0, 0, 0);

      if (startDate > today) {
        return res.status(400).json({
          message: "This reservation is not scheduled to start yet."
        });
      }

      equipmentId = reservation.equipmentId;

      rentalData = {
        customerId: reservation.customerId,
        equipmentId: reservation.equipmentId,
        reservationId: reservation._id,
        checkOutDate: new Date(),
        dueDate: reservation.endDate,
        rentalDays: reservation.totalDays,
        totalAmount: reservation.totalPrice,
        lateFee: 0,
        status: "Active"
      };
    } else {
      // Manual rental created by Admin
      equipmentId = req.body.equipmentId;

      rentalData = {
        ...req.body,
        status: "Active"
      };
    }

    // Prevent manual rentals from overlapping approved reservations
    if (!req.body.reservationId) {
      const conflictingReservation = await Reservation.findOne({
        equipmentId: rentalData.equipmentId,
        status: "Approved",
        startDate: { $lt: new Date(rentalData.dueDate) },
        endDate: { $gt: new Date(rentalData.checkOutDate) }
      });

      if (conflictingReservation) {
        return res.status(400).json({
          message: "This equipment is already reserved for the selected dates."
        });
      }
    }

    // Deduct available equipment stock
    const equipment = await Equipment.findOneAndUpdate(
      {
        _id: equipmentId,
        status: "Available",
        availableQuantity: { $gt: 0 }
      },
      {
        $inc: { availableQuantity: -1 }
      },
      { new: true }
    );

    if (!equipment) {
      return res.status(400).json({
        message: "Equipment is unavailable or out of stock."
      });
    }

    stockDeducted = true;

    rentalData.pricePerDay = equipment.pricePerDay;

    if (equipment.availableQuantity === 0) {
      await Equipment.findByIdAndUpdate(equipmentId, {
        status: "Unavailable"
      });
    }

    // Create the rental
    const rental = await Rental.create(rentalData);

    // Mark the reservation as checked out
    if (req.body.reservationId) {
      await Reservation.findByIdAndUpdate(
        req.body.reservationId,
        { status: "Checked In" }
      );
    }

    return res.status(201).json({
      message: "Rental created successfully.",
      rental
    });
  } catch (error) {
    // Restore stock if the operation fails
    if (stockDeducted && equipmentId) {
      const equipment = await Equipment.findByIdAndUpdate(
        equipmentId,
        { $inc: { availableQuantity: 1 } },
        { new: true }
      );

      if (equipment) {
        await Equipment.findByIdAndUpdate(equipmentId, {
          status: "Available"
        });
      }
    }

    return res.status(400).json({
      message: error.message
    });
  }
};

// Renter requests to return equipment early
export const requestEarlyReturn = async (req, res) => {
  try {
    const rental = await Rental.findById(req.params.id);

    if (!rental) {
      return res.status(404).json({
        message: "Rental not found."
      });
    }

    if (!["Active", "Overdue"].includes(rental.status)) {
      return res.status(400).json({
        message: "Only active rentals can request an early return."
      });
    }

    if (rental.returnRequested) {
      return res.status(400).json({
        message: "A return request has already been submitted."
      });
    }

    rental.returnRequested = true;
    await rental.save();

    return res.status(200).json({
      message: "Early return request submitted.",
      rental
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
};

// Update rental or mark as returned
export const updateRental = async (req, res) => {
  try {
    const existingRental = await Rental.findById(req.params.id);

    if (!existingRental) {
      return res.status(404).json({
        message: "Rental not found."
      });
    }

    if (
      existingRental.status === "Returned" &&
      req.body.status &&
      req.body.status !== "Returned"
    ) {
      return res.status(400).json({
        message: "A returned rental cannot be reactivated."
      });
    }

    if (req.body.status === "Returned") {
      if (existingRental.status === "Returned") {
        return res.status(200).json(existingRental);
      }

      const rental = await Rental.findOneAndUpdate(
        {
          _id: req.params.id,
          status: { $in: ["Active", "Overdue"] }
        },
        {
          $set: {
            ...req.body,
            status: "Returned"
          }
        },
        { new: true, runValidators: true }
      );

      if (!rental) {
        return res.status(404).json({
          message: "Rental not found or already returned."
        });
      }

      // Restore equipment quantity
      const equipment = await Equipment.findByIdAndUpdate(
        rental.equipmentId,
        { $inc: { availableQuantity: 1 } },
        { new: true }
      );

      if (equipment) {
        await Equipment.findByIdAndUpdate(equipment._id, {
          status: "Available"
        });
      }

      return res.status(200).json({
        message: "Rental returned and equipment quantity restored.",
        rental
      });
    }

    const rental = await Rental.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    return res.status(200).json(rental);
  } catch (error) {
    return res.status(400).json({
      message: error.message
    });
  }
};

// Delete rental
export const deleteRental = async (req, res) => {
  try {
    const rental = await Rental.findById(req.params.id);

    if (!rental) {
      return res.status(404).json({
        message: "Rental not found."
      });
    }

    await Rental.findByIdAndDelete(req.params.id);

    // Restore stock if the rental was not returned
    if (["Active", "Overdue"].includes(rental.status)) {
      const equipment = await Equipment.findByIdAndUpdate(
        rental.equipmentId,
        { $inc: { availableQuantity: 1 } },
        { new: true }
      );

      if (equipment) {
        await Equipment.findByIdAndUpdate(equipment._id, {
          status: "Available"
        });
      }
    }

    return res.status(200).json({
      message: "Rental deleted successfully."
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
};