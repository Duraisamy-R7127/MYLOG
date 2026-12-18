const express = require('express');
const router = express.Router();
const certificateController = require('../controllers/certificateController');
const { protect } = require('../middleware/auth');
const { createUploader } = require('../config/upload');

const uploadCert = createUploader('certificates');

router.use(protect);

router.get('/', certificateController.getCertificates);
router.post('/', uploadCert.single('file'), certificateController.createCertificate);
router.put('/:id', uploadCert.single('file'), certificateController.updateCertificate);
router.delete('/:id', certificateController.deleteCertificate);
router.get('/:id/download', certificateController.downloadCertificate);
router.get('/:id/preview', certificateController.previewCertificate);

module.exports = router;
