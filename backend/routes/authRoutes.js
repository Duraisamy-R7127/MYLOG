const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { createUploader } = require('../config/upload');

const uploadAvatar = createUploader('images');

router.use(protect);

router.get('/me', authController.getMe);
router.put('/profile', authController.updateProfile);
router.post('/profile/picture', uploadAvatar.single('picture'), authController.uploadProfilePicture);
router.get('/profile/picture', authController.getProfilePicture);
router.get('/export-data', authController.exportPersonalData);

module.exports = router;
