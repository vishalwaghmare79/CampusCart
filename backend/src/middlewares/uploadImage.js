import multer from "multer";
import cloudinary from "../config/cloudinary.js";
import fs from "fs";
import os from "os";
import crypto from "crypto";

// Files only wait here until they are sent to Cloudinary.
const uploadDir = os.tmpdir();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, crypto.randomUUID());
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) return cb(null, true);
    cb(Object.assign(new Error("Only JPEG, PNG and WebP images are allowed"), { status: 400 }));
  },
});

const uploadImage = (req, res, next) => {
  if (!req.file) {
    return next();
  }

  cloudinary.uploader.upload(req.file.path, (error, result) => {
    // Delete the temporary file
    fs.unlink(req.file.path, (unlinkErr) => {
      if (unlinkErr) {
        console.error("Error deleting temporary file:", unlinkErr);
      }
    });

    if (error) {
      return next(error);
    }

    req.file.path = result.secure_url;
    req.file.filename = result.public_id;
    next();
  });
};

export { upload, uploadImage };
