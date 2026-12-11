import jwt from "jsonwebtoken";

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ message: "Please log in first." });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

export const requireCustomer = (req, res, next) => {
  authenticate(req, res, () => {
    if (req.user.role !== "Customer") {
      return res.status(403).json({
        message: "Only customer accounts can access this route.",
      });
    }

    next();
  });
};

export const requireAuthenticated = (req, res, next) => {
  authenticate(req, res, next);
};

export const requireAdmin = (req, res, next) => {
  authenticate(req, res, () => {
    if (req.user.role !== "Admin") {
      return res.status(403).json({
        message: "Only admin accounts can manage equipment.",
      });
    }

    next();
  });
};