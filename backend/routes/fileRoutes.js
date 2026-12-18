const express = require('express');
const router = express.Router();
const fileController = require('../controllers/fileController');
const { protect } = require('../middleware/auth');
const { createUploader } = require('../config/upload');

const upload = createUploader('files');

router.use(protect);

router.get('/', fileController.getFiles);
router.post('/', upload.single('file'), fileController.uploadFile);
router.put('/:id', fileController.updateFileMetadata);
router.delete('/:id', fileController.deleteFile);
router.get('/:id/download', fileController.downloadFile);
router.get('/:id/preview', fileController.previewFile);

module.exports = router;
