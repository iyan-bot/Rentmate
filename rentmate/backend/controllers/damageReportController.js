import DamageReport from "../models/DamageReport.js";

export const getDamageReports = async (req, res) => {
  try {
    const reports = await DamageReport.find()
      .populate("rentalId")
      .populate("customerId", "firstName lastName")
      .populate("equipmentId", "equipmentName")
      .sort({ createdAt: -1 });

    res.status(200).json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export const getCustomerDamageReports = async (req, res) => {
  try {
    const reports = await DamageReport.find({
      customerId: req.params.customerId
    })
      .populate("equipmentId", "equipmentName")
      .populate("rentalId")
      .sort({ createdAt: -1 });

    res.status(200).json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createDamageReport = async (req, res) => {
  try {
    const report = await DamageReport.create(req.body);

    res.status(201).json({
      message: "Damage report created successfully",
      report
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateDamageReport = async (req, res) => {
  try {
    const { status, severity, repairCost } = req.body;

    const allowedStatuses = [
      "Pending",
      "Under Review",
      "Resolved",
      "Rejected"
    ];

    const allowedSeverities = ["Minor", "Moderate", "Major"];
    const updates = {};

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid report status" });
      }
      updates.status = status;
    }

    if (severity !== undefined) {
      if (!allowedSeverities.includes(severity)) {
        return res.status(400).json({ message: "Invalid severity" });
      }
      updates.severity = severity;
    }

    if (repairCost !== undefined) {
      if (Number(repairCost) < 0 || !Number.isFinite(Number(repairCost))) {
        return res.status(400).json({ message: "Invalid repair cost" });
      }
      updates.repairCost = Number(repairCost);
    }

    const report = await DamageReport.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate("rentalId")
      .populate("customerId", "firstName lastName")
      .populate("equipmentId", "equipmentName");

    if (!report) {
      return res.status(404).json({ message: "Damage report not found" });
    }

    res.status(200).json(report);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteDamageReport = async (req, res) => {
  try {
    const report = await DamageReport.findByIdAndDelete(req.params.id);

    if (!report) {
      return res.status(404).json({ message: "Damage report not found" });
    }

    res.status(200).json({
      message: "Damage report deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
