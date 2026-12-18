const express = require('express');
const router = express.Router();
const leetcodeController = require('../controllers/leetcodeController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/stats', leetcodeController.getStats);
router.route('/').get(leetcodeController.getProblems).post(leetcodeController.createProblem);
router
  .route('/:id')
  .get(leetcodeController.getProblemById)
  .put(leetcodeController.updateProblem)
  .delete(leetcodeController.deleteProblem);

module.exports = router;
