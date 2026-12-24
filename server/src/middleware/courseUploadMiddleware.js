import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDirectory = path.resolve(
  process.cwd(),
  "uploads",
  "courses"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const uniqueName = `${Date.now()}-${Math.round(
      Math.random() * 1e9
    )}${extension}`;

    callback(null, uniqueName);
  },
});

// Allowed MIME type and corresponding extensions
const allowedTypes = {
  "video/mp4": [".mp4"],
  "video/webm": [".webm"],
  "video/ogg": [".ogg"],

  "application/pdf": [".pdf"],
  "application/vnd.ms-powerpoint": [".ppt"],
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],

  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

const fileFilter = (req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const allowedExtensions = allowedTypes[file.mimetype];

  if (!allowedExtensions || !allowedExtensions.includes(extension)) {
    return callback(
      new Error(
        "Unsupported file type. Upload MP4, WebM, OGG, PDF, PPT, PPTX, DOC or DOCX files."
      )
    );
  }

  callback(null, true);
};

export const uploadCourseFile = multer({
  storage,
  fileFilter,

  limits: {
    fileSize: 500 * 1024 * 1024, // Maximum 500 MB
    files: 1,
  },
});