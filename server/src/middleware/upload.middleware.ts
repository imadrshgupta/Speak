import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import AppError from "../utils/AppError";
import { HTTP_STATUS } from "../constants/httpStatus";

// Uploads are stored on local disk under <cwd>/uploads/avatars
const avatarsDir = path.join(process.cwd(), "uploads", "avatars");
fs.mkdirSync(avatarsDir, { recursive: true });

// Whitelist BOTH the mime type and the file extension. The extension is what
// express.static uses to decide the Content-Type, so only allowing trusted
// image extensions prevents serving uploaded HTML/JS as text/html (stored XSS).
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (
    !ALLOWED_MIME_TYPES.includes(file.mimetype) ||
    !ALLOWED_EXTENSIONS.includes(ext)
  ) {
    return cb(
      new AppError(
        "Only image files (JPG, PNG, WEBP, GIF) are allowed",
        HTTP_STATUS.BAD_REQUEST
      )
    );
  }
  cb(null, true);
};

export const uploadAvatar = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
