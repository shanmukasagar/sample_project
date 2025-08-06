const { ObjectId, GridFSBucket } = require('mongodb');
const {connectToMongo, getDB} = require("../models/db");
const dotenv = require('dotenv');
dotenv.config();

const getAllUploadedFiles = async (req, res) => {
  try {
    const formId = req.query.formId; // Get formID from query parameters
    const bucketName = req.query.bucketName || 'uploads'; // Default to 'uploads' if not provided
    if (!formId) {
      return res.status(400).json({ error: 'formID is required' });
    }
    await connectToMongo();
    const uploadsCollection = getDB().collection(`${bucketName}.files`);
    const files = await uploadsCollection.find({ "metadata.form_id": formId })
      .project({ filename: 1, metadata: 1, uploadDate: 1 })
      .toArray();

    res.status(200).json(files); 
  } catch (error) {
    console.error('Error fetching files:', error);
    res.status(500).json({error : 'Error fetching files'});
  }
}

const streamFile = async (req, res) => {
  try {
    const fileId = req.params.id;
    if (!fileId) {
      return res.status(400).json({ error: 'File ID is required' });
    }

    await connectToMongo();
    const db = getDB();
    const bucket = new GridFSBucket(db, { bucketName: 'uploads' });

    const fileDoc = await db.collection('uploads.files').findOne({ _id: new ObjectId(fileId) });

    if (!fileDoc) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.set({
      'Content-Type': fileDoc.metadata?.contentType || 'application/octet-stream',
      'Content-Disposition': `inline; filename="${fileDoc.metadata?.originalName || fileDoc.filename}"`
    });

    bucket.openDownloadStream(new ObjectId(fileId)).pipe(res);
  } catch (error) {
    console.error('Error streaming file:', error);
    res.status(500).json({ error: 'Error streaming file' });
  }
};

module.exports = {  getAllUploadedFiles, streamFile};
