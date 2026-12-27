import { Router } from "express";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.mimetype)) {
      callback(new Error("Only JPEG, PNG, and WebP images are allowed."));
      return;
    }

    callback(null, true);
  },
});

router.post("/product-image", requireAdmin, (req, res) => {
  upload.single("image")(req, res, async (error) => {
    if (error instanceof multer.MulterError) {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "Image must be 5 MB or smaller."
          : "Unable to process the uploaded image.";

      return res.status(400).json({ success: false, message });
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

    try {
      const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

      const result = await cloudinary.uploader.upload(dataUri, {
        folder: "ecommexe/products",
        resource_type: "image",
        unique_filename: true,
        overwrite: false,
      });

      return res.status(201).json({
        success: true,
        data: {
          imageUrl: result.secure_url,
          publicId: result.public_id,
        },
        message: "Product image uploaded successfully.",
      });
    } catch (uploadError) {
      console.error("Product image upload failed:", uploadError);

      return res.status(502).json({
        success: false,
        message: "Unable to upload image. Please try again.",
      });
    }
  });
});

export default router;
