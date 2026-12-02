import jwt from "jsonwebtoken";

export const requireCustomer = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ message: "Please log in first." });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Invalid or expired token." });
  }

  if (decoded.role !== "Customer") {
    return res.status(403).json({
      message: "Only customer accounts can add equipment.",
    });
  }

  req.user = decoded;
  next();
};