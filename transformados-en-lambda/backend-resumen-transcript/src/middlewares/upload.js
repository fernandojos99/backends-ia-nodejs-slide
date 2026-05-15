import multer from "multer";

const storage = multer.memoryStorage(); // guarda el archivo en RAM, no en disco

const fileFilter = (req, file, cb) => {
  const allowed = [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword"
  ];

  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Solo se permiten archivos Word (.doc, .docx)"), false);
  }
};

export const uploadWord = multer({ storage, fileFilter }).single("archivo");