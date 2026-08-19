const cloudinary = require('../config/cloudinary');
const { asyncHandler } = require('../middleware/errorHandler');

// POST /api/uploads/image  (multipart/form-data, field name: "image")
// Streams the uploaded file buffer straight to Cloudinary — no temp file on disk.
const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image file provided' });
  }

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    return res.status(503).json({
      success: false,
      message: 'Image uploads are not configured. Set CLOUDINARY_* variables in backend/.env',
    });
  }

  const uploadResult = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'nexacommerce/products', resource_type: 'image' },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(req.file.buffer);
  });

  res.json({
    success: true,
    message: 'Image uploaded',
    data: { url: uploadResult.secure_url, publicId: uploadResult.public_id },
  });
});

module.exports = { uploadImage };
