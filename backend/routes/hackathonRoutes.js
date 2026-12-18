const express = require('express');
const router = express.Router();
const hackathonController = require('../controllers/hackathonController');
const { protect } = require('../middleware/auth');
const { createUploader } = require('../config/upload');

const uploadDoc = createUploader('files');

router.use(protect);

router.route('/').get(hackathonController.getHackathons).post(hackathonController.createHackathon);
router
  .route('/:id')
  .get(hackathonController.getHackathonById)
  .put(hackathonController.updateHackathon)
  .delete(hackathonController.deleteHackathon);

router.post('/:id/rounds', hackathonController.addRound);
router.put('/:id/rounds/:roundId', hackathonController.updateRound);
router.delete('/:id/rounds/:roundId', hackathonController.deleteRound);

router.post('/:id/documents', uploadDoc.single('document'), hackathonController.uploadDocument);
router.get('/:id/documents/:docId/download', hackathonController.downloadDocument);
router.delete('/:id/documents/:docId', hackathonController.deleteDocument);

module.exports = router;
