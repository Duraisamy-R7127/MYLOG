const express = require('express');
const router = express.Router();
const resumeController = require('../controllers/resumeController');
const { protect } = require('../middleware/auth');
const { createUploader } = require('../config/upload');

const uploadResume = createUploader('resumes');

router.use(protect);

router.get('/', resumeController.getResumes);
router.post('/', uploadResume.single('file'), resumeController.uploadResume);
router.put('/:id', uploadResume.single('file'), resumeController.updateResume);
router.patch('/:id/primary', resumeController.setPrimaryResume);
router.delete('/:id', resumeController.deleteResume);
router.get('/:id/download', resumeController.downloadResume);
router.get('/:id/preview', resumeController.previewResume);

module.exports = router;
