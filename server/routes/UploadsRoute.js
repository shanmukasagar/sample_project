const express = require('express');
const multer = require('multer');
const { MongoClient, GridFSBucket, ObjectId } = require('mongodb');
const { getAllUploadedFiles, streamFile } = require("../controllers/UploadsController");
const { verifyToken } = require("../config/VerifyToken");

const router = express.Router();

// MongoDB setup
const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);
client.connect().then(() => console.log('MongoDB connected!'));

const upload = multer({ storage: multer.memoryStorage() });

/**
 * Reusable GridFS upload handler
 */
const handleUpload = async (req, res, bucketName) => {
  try {
    const db = client.db('NIMS_Forms');
    const bucket = new GridFSBucket(db, { bucketName });

    const { formID: formId, isEdit } = req.body;
    const editMode = isEdit === 'true';

    for (const file of req.files) {
      const idMatch = file.fieldname.match(/file_(\d+)/);
      if (!idMatch) continue;

      const labelId = idMatch[1];
      const labelName = req.body[`label_name_${labelId}`] || `Checklist item ${labelId}`;
      const fileName = `${Date.now()}-${file.originalname}`;

      // Delete existing file if editing
      if (editMode && formId) {
        const oldFile = await db.collection(`${bucketName}.files`).findOne({
          "metadata.form_id": formId,
          "metadata.label_id": labelId,
        });

        if (oldFile) {
          try {
            await bucket.delete(oldFile._id);
            console.log(`Deleted old file from '${bucketName}': ${oldFile._id}`);
          } catch (err) {
            console.error(`Failed to delete old file (${oldFile._id}):`, err);
          }
        }
      }

      // Upload new file
      const uploadStream = bucket.openUploadStream(fileName, {
        chunkSizeBytes: 255 * 1024,
        metadata: {
          file_name: fileName,
          originalName: file.originalname,
          contentType: file.mimetype,
          form_id: formId,
          label_id: labelId,
          label_name: labelName
        },
      });

      uploadStream.end(file.buffer);
      uploadStream.on('finish', () => {
        console.log(`File uploaded to '${bucketName}' with _id: ${uploadStream.id}`);
      });
    }

    res.status(200).send(`${bucketName === 'uploads' ? 'Research' : 'Checklist'} files uploaded successfully.`);
  } catch (err) {
    console.error(`Upload error in '${bucketName}':`, err);
    res.status(500).send('Upload failed.');
  }
};

// 🔹 POST /research - upload research files
router.post('/research', upload.any(), (req, res) => handleUpload(req, res, 'uploads'));

// 🔹 POST /upload - upload medical files
router.post('/upload', upload.any(), (req, res) => handleUpload(req, res, 'medical_uploads'));

// 🔹 Fetch and stream routes
router.get("/files", verifyToken, getAllUploadedFiles);
router.get("/files/view/:id", streamFile);

module.exports = router;
