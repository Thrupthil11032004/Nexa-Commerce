const express = require('express');
const multer = require('multer');
const router = express.gitRouter();
const { uploadImage } = require('../controllers/uploadController');
const { authenticate, authorize } = require('../middleware/auth');

// In-memory storage: file never touches disk, streamed directly to Cloudinary.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'));
    }
    cb(null, true);
  },
});

router.post('/image', authenticate, authorize('admin', 'manager'), upload.single('image'), uploadImage);

module.exports = router;
