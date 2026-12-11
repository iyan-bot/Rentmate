import Rental from "../models/Rental.js";
import Equipment from "../models/Equipment.js";
import Reservation from "../models/Reservation.js";

// Get all rentals
export const getRentals = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    let filter = {};

    if (req.user?.role === "Customer") {
      const ownerEquipment = await Equipment.find({ ownerId: userId }).select("_id");
      filter = {
        equipmentId: { $in: ownerEquipment.map((item) => item._id) }
      };
    } else if (req.user?.role !== "Admin") {
      return res.status(403).json({
        message: "You are not authorized to view rentals."
      });
    }

    const rentals = await Rental.find(filter)
      .populate({
        path: "equipmentId",
        select: "equipmentName ownerId",
        populate: {
          path: "ownerId",
          select: "firstName lastName"
        }
      })
      .populate("customerId", "firstName lastName email");

    res.status(200).json(rentals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get rentals for a specific customer
export const getCustomerRentals = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    if (String(userId) !== String(req.params.customerId)) {
      return res.status(403).json({
        message: "You can only view your own rentals."
      });
    }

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
  let reservationClaimed = false;
  let reservationId = null;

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

      const userId = req.user?._id || req.user?.id;
      const isAdmin = req.user?.role === "Admin";
      const isEquipmentOwner = isAdmin
        ? true
        : Boolean(await Equipment.exists({
            _id: reservation.equipmentId,
            ownerId: userId
          }));

      if (!isAdmin && !isEquipmentOwner) {
        return res.status(403).json({
          message: "Only an admin or the equipment owner can check out this reservation."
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

      const endDate = new Date(reservation.endDate);
      endDate.setHours(0, 0, 0, 0);

      if (startDate > today || endDate < today) {
        return res.status(400).json({
          message: "This reservation is not eligible for checkout today."
        });
      }

      const claimedReservation = await Reservation.findOneAndUpdate(
        { _id: reservation._id, status: "Approved" },
        { $set: { status: "Checked In" } },
        { new: true, runValidators: true }
      );

      if (!claimedReservation) {
        return res.status(409).json({
          message: "This reservation is no longer available for checkout."
        });
      }
      reservationClaimed = true;
      reservationId = reservation._id;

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
      if (req.user?.role !== "Admin") {
        return res.status(403).json({
          message: "Only admins can create manual rentals."
        });
      }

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
      throw new Error("Equipment is unavailable or out of stock.");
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

    if (reservationClaimed && reservationId) {
      await Reservation.findOneAndUpdate(
        { _id: reservationId, status: "Checked In" },
        { $set: { status: "Approved" } }
      );
    }

    return res.status(400).json({
      message: error.message
    });
  }
};

// Renter requests to return equipment early
export const requestEarlyReturn = async (req, res) => {
  try {
    const customerId = req.user?._id || req.user?.id;

    if (!customerId) {
      return res.status(401).json({
        message: "Please log in first."
      });
    }

    const rental = await Rental.findOneAndUpdate(
      {
        _id: req.params.id,
        customerId,
        status: "Active",
        dueDate: { $gt: new Date() },
        returnRequested: { $ne: true }
      },
      {
        $set: { returnRequested: true }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!rental) {
      return res.status(400).json({
        message: "Rental is not eligible for early return or a request already exists."
      });
    }

    return res.status(200).json({
      message: "Early return request submitted successfully.",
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
    if (req.body.status !== "Returned") {
      return res.status(400).json({
        message: "Only physical return confirmation is supported."
      });
    }

    const existingRental = await Rental.findById(req.params.id);

    if (!existingRental) {
      return res.status(404).json({
        message: "Rental not found."
      });
    }

    if (existingRental.status === "Returned") {
      return res.status(409).json({
        message: "This rental has already been returned."
      });
    }

    const userId = req.user?._id || req.user?.id;
    const isAdmin = req.user?.role === "Admin";
    const isEquipmentOwner = userId
      ? await Equipment.exists({
          _id: existingRental.equipmentId,
          ownerId: userId
        })
      : false;

    if (!isAdmin && !isEquipmentOwner) {
      return res.status(403).json({
        message: "Only an admin or the equipment owner can confirm a return."
      });
    }

    const rental = await Rental.findOneAndUpdate(
      {
        _id: req.params.id,
        status: { $in: ["Active", "Overdue"] }
      },
      {
        $set: {
          status: "Returned",
          actualReturnDate: new Date(),
          returnRequested: false
        }
      },
      { new: true, runValidators: true }
    );

    if (!rental) {
      return res.status(409).json({
        message: "Rental not found or already returned."
      });
    }

    let stockRestored = false;
    try {
      const equipment = await Equipment.findByIdAndUpdate(
        rental.equipmentId,
        {
          $inc: { availableQuantity: 1 },
          $set: { status: "Available" }
        },
        { new: true }
      );

      if (!equipment) {
        throw new Error("The associated equipment could not be found.");
      }
      stockRestored = true;

      if (rental.reservationId) {
        const reservation = await Reservation.findByIdAndUpdate(
          rental.reservationId,
          { $set: { status: "Completed" } },
          { new: true, runValidators: true }
        );

        if (!reservation) {
          throw new Error("The associated reservation could not be found.");
        }
      }
    } catch (error) {
      if (stockRestored) {
        await Equipment.findByIdAndUpdate(rental.equipmentId, {
          $inc: { availableQuantity: -1 }
        });
      }

      await Rental.findOneAndUpdate(
        { _id: rental._id, status: "Returned" },
        {
          $set: {
            status: existingRental.status,
            actualReturnDate: existingRental.actualReturnDate,
            returnRequested: existingRental.returnRequested
          }
        }
      );
      throw error;
    }

    return res.status(200).json({
      message: "Rental returned and equipment quantity restored.",
      rental
    });
  } catch (error) {
    return res.status(400).json({
      message: error.message
    });
  }
};

// Delete rental
export const deleteRental = async (req, res) => {
  try {
    if (req.user?.role !== "Admin") {
      return res.status(403).json({
        message: "Only admins can delete rentals."
      });
    }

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