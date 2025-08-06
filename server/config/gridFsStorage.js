const { GridFsStorage } = require('multer-gridfs-storage');
const { MongoClient } = require('mongodb');
const dotenv = require('dotenv');
dotenv.config();

// Optional: Check MongoDB connection status
const uri = process.env.MONGOOSE_URI;
const client = new MongoClient(uri,);

client.connect()
  .then(() => {
    console.log('MongoDB connected (gridFsStorage.js)');
    client.close(); // Close after checking
  })
  .catch((err) => {
    console.error('MongoDB connection error (gridFsStorage.js):', err);
  });

// A more robust backend approach
const storage = new GridFsStorage({
  url: process.env.MONGOOSE_URI,
  file: (req, file) => {
    return new Promise((resolve, reject) => {
      // Ensure this is an actual file object from multer
      if (!file || !file.fieldname) {
        // This case should ideally not happen for file uploads,
        // but if it does, rejecting is a safe bet.
        return reject(new Error('Invalid file object provided.'));
      }

      try {
        const fieldParts = file.fieldname.split("_");
        const id = fieldParts[1];

        // If the fieldname doesn't match your expected format, reject it.
        // This is safer than resolving with undefined.
        if (fieldParts[0] !== 'file' || !id) {
          return reject(new Error('Invalid fieldname format.'));
        }

        const filename = `file_${Date.now()}`;
        const fileInfo = {
          filename,
          bucketName: 'uploads',
          metadata: {
            label: req.body[`label_name_${id}`] || "",
            formId: req.body.formID,
            originalName: file.originalname
          }
        };

        resolve(fileInfo);
      } catch (error) {
        console.error("File config error:", error);
        reject(error);
      }
    });
  }
});

module.exports = storage;
