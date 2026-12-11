import bcrypt from "bcrypt";
import Admin from "../models/Admin.js";
import { generateAdminToken } from "../services/jwt.service.js";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 5;

export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and PIN/password are required"
      });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase() });

    if (!admin) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    if (!admin.isActive) {
      return res.status(403).json({
        message: "Admin account is deactivated"
      });
    }

    if (admin.lockedUntil && admin.lockedUntil > new Date()) {
      const retryAfterSeconds = Math.ceil((admin.lockedUntil.getTime() - Date.now()) / 1000);
      return res.status(423).json({
        message: `Too many attempts. Try again in ${Math.ceil(retryAfterSeconds / 60)} minute(s)`,
        retryAfterSeconds
      });
    }

    const isMatch = await bcrypt.compare(String(password), admin.passwordHash);

    if (!isMatch) {
      admin.failedAttempts = (admin.failedAttempts || 0) + 1;
      if (admin.failedAttempts >= MAX_ATTEMPTS) {
        admin.failedAttempts = 0;
        admin.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
      }
      await admin.save();

      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    admin.failedAttempts = 0;
    admin.lockedUntil = null;
    admin.lastLoginAt = new Date();
    await admin.save();

    const token = generateAdminToken(admin);

    res.json({
      message: "Login successful",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
};
