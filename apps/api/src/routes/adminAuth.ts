import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";

const router = Router();
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
const COOKIE_NAME = "ecommexe_admin_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/admin",
};

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      callback(new Error("Only JPEG, PNG, and WebP images are allowed."));
      return;
    }

    callback(null, true);
  },
});

function hasValidImageSignature(
  buffer: Buffer,
  mimeType: string
): boolean {
  if (mimeType === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );
  }

  if (mimeType === "image/webp") {
    return (
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }

  return false;
}

async function deleteCloudinaryImage(
  publicId: string | null | undefined
): Promise<void> {
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
    });
  } catch (error) {
    console.error("Cloudinary avatar cleanup failed:", error);
  }
}

router.post("/login", async (req, res) => {
const body = req.body ?? {};

  const email =
    typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";

  const password =
    typeof body.password === "string"
      ? body.password
      : "";

  if (!email || !password || email.length > 255 || password.length > 128) {
    return res.status(400).json({
      success: false,
      message: "A valid email and password are required.",
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "Authentication is not configured.",
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, full_name, email, password_hash, role, session_version
       FROM admin_users
       WHERE email = $1 AND is_active = TRUE
       LIMIT 1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const admin = result.rows[0];
    const passwordMatches = await bcrypt.compare(
      password,
      admin.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      { adminId: String(admin.id),
        sessionVersion: Number(admin.session_version),
       },
      secret,
      { expiresIn: "8h" }
    );

    res.cookie(COOKIE_NAME, token, {
      ...cookieOptions,
      maxAge: SESSION_DURATION,
    });

    return res.status(200).json({
      success: true,
      message: "Admin login successful.",
      admin: {
        id: String(admin.id),
        fullName: admin.full_name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Admin login failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process admin login.",
    });
  }
});

router.get("/me", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, role, avatar_url
       FROM admin_users
       WHERE id = $1 AND is_active = TRUE
       LIMIT 1`,
      [req.admin!.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Admin account is unavailable.",
      });
    }

    const admin = result.rows[0];

    return res.status(200).json({
      success: true,
      admin: {
        id: String(admin.id),
        fullName: admin.full_name,
        email: admin.email,
        role: admin.role,
        avatarUrl: admin.avatar_url,
      },
    });
  } catch (error) {
    console.error("Admin profile lookup failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve admin profile.",
    });
  }
});

router.patch("/profile", requireAdmin, async (req, res) => {
  const fullName =
    typeof req.body?.fullName === "string"
      ? req.body.fullName.trim()
      : "";

  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

  if (!fullName || fullName.length > 150) {
    return res.status(400).json({
      success: false,
      message: "Name must be between 1 and 150 characters.",
    });
  }

  if (
    !email ||
    email.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid email address.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE admin_users
       SET full_name = $1, email = $2, updated_at = NOW()
       WHERE id = $3 AND is_active = TRUE
       RETURNING id, full_name, email, role, avatar_url`,
       [fullName, email, req.admin!.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Admin account not found.",
      });
    }

    const admin = result.rows[0];

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      admin: {
        id: String(admin.id),
        fullName: admin.full_name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return res.status(409).json({
        success: false,
        message: "That email address is already in use.",
      });
    }

    console.error("Admin profile update failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update admin profile.",
    });
  }
});

router.post("/avatar", requireAdmin, (req, res) => {
  avatarUpload.single("image")(req, res, async (error) => {
    if (error instanceof multer.MulterError) {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "Image must be 5 MB or smaller."
          : "Unable to process the uploaded image.";

      return res.status(400).json({
        success: false,
        message,
      });
    }

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message || "Invalid image upload.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
    }

    if (!hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: "The uploaded file is not a valid supported image.",
      });
    }

    let newPublicId: string | undefined;

    try {
      const current = await pool.query(
        `SELECT avatar_public_id
         FROM admin_users
         WHERE id = $1 AND is_active = TRUE
         LIMIT 1`,
        [req.admin!.id]
      );

      if (current.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found.",
        });
      }

      const oldPublicId = current.rows[0].avatar_public_id as
        | string
        | null;

      const dataUri =
        `data:${req.file.mimetype};base64,` +
        req.file.buffer.toString("base64");

      const uploaded = await cloudinary.uploader.upload(dataUri, {
        folder: "ecommexe/avatars/admins",
        resource_type: "image",
        unique_filename: true,
        overwrite: false,
      });

      newPublicId = uploaded.public_id;

      const updated = await pool.query(
        `UPDATE admin_users
         SET avatar_url = $1,
             avatar_public_id = $2,
             updated_at = NOW()
         WHERE id = $3 AND is_active = TRUE
         RETURNING id, full_name, email, role, avatar_url`,
        [
          uploaded.secure_url,
          uploaded.public_id,
          req.admin!.id,
        ]
      );

      if (updated.rows.length === 0) {
        await deleteCloudinaryImage(newPublicId);

        return res.status(404).json({
          success: false,
          message: "Admin account not found.",
        });
      }

      const admin = updated.rows[0];

      // Only remove the previous image after the database update succeeds.
      if (oldPublicId && oldPublicId !== newPublicId) {
        await deleteCloudinaryImage(oldPublicId);
      }

      return res.status(200).json({
        success: true,
        message: "Profile picture updated successfully.",
        admin: {
          id: String(admin.id),
          fullName: admin.full_name,
          email: admin.email,
          role: admin.role,
          avatarUrl: admin.avatar_url,
        },
      });
    } catch (uploadError) {
      if (newPublicId) {
        await deleteCloudinaryImage(newPublicId);
      }

      console.error("Admin avatar upload failed:", uploadError);

      return res.status(500).json({
        success: false,
        message: "Unable to update profile picture. Please try again.",
      });
    }
  });
});

router.delete("/avatar", requireAdmin, async (req, res) => {
  try {
    const current = await pool.query(
      `SELECT avatar_public_id
       FROM admin_users
       WHERE id = $1 AND is_active = TRUE
       LIMIT 1`,
      [req.admin!.id]
    );

    if (current.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Admin account not found.",
      });
    }

    const oldPublicId = current.rows[0].avatar_public_id as
      | string
      | null;

    const updated = await pool.query(
      `UPDATE admin_users
       SET avatar_url = NULL,
           avatar_public_id = NULL,
           updated_at = NOW()
       WHERE id = $1 AND is_active = TRUE
       RETURNING id, full_name, email, role, avatar_url`,
      [req.admin!.id]
    );

    await deleteCloudinaryImage(oldPublicId);

    const admin = updated.rows[0];

    return res.status(200).json({
      success: true,
      message: "Profile picture removed successfully.",
      admin: {
        id: String(admin.id),
        fullName: admin.full_name,
        email: admin.email,
        role: admin.role,
        avatarUrl: null,
      },
    });
  } catch (error) {
    console.error("Admin avatar removal failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to remove profile picture. Please try again.",
    });
  }
});

router.post("/change-password", requireAdmin, async (req, res) => {
  const currentPassword =
    typeof req.body?.currentPassword === "string"
      ? req.body.currentPassword
      : "";

  const newPassword =
    typeof req.body?.newPassword === "string"
      ? req.body.newPassword
      : "";

  if (
    !currentPassword ||
    newPassword.length < 12 ||
    Buffer.byteLength(newPassword, "utf8") > 72
  ) {
    return res.status(400).json({
      success: false,
      message: "Your new password must be at least 12 characters and no more than 72 bytes.",
    });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({
      success: false,
      message: "Your new password must be different from your current password.",
    });
  }

  try {
    const result = await pool.query(
      `SELECT password_hash
       FROM admin_users
       WHERE id = $1 AND is_active = TRUE
       LIMIT 1`,
      [req.admin!.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Admin account not found.",
      });
    }

    const matches = await bcrypt.compare(
      currentPassword,
      result.rows[0].password_hash
    );

    if (!matches) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await pool.query(
      `UPDATE admin_users
       SET password_hash = $1,
           session_version = session_version + 1,
           updated_at = NOW()
       WHERE id = $2 AND is_active = TRUE`,
      [passwordHash, req.admin!.id]
    );

    res.clearCookie(COOKIE_NAME, cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Password changed successfully. Please sign in again.",
    });
  } catch (error) {
    console.error("Admin password change failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to change admin password.",
    });
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);

  return res.status(200).json({
    success: true,
    message: "Admin logged out successfully.",
  });
});

export default router;
