
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Local development: samee folder-ka avatars
const uploadPath = path.join(__dirname, '../uploads/avatars');

if (!process.env.VERCEL && !fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

// Local: disk storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadPath);
  },

  filename: function (req, file, cb) {
    const extension = path.extname(file.originalname).toLowerCase();

    const filename =
      'avatar-' +
      Date.now() +
      '-' +
      Math.round(Math.random() * 1e9) +
      extension;

    cb(null, filename);
  },
});

// Ogolow sawirrada kaliya
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG and WEBP images are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

module.exports = upload;
