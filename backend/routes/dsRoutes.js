const express = require('express');
const router = express.Router();
const dsController = require('../controllers/dsController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/stats', dsController.getStats);

router.get('/categories', dsController.getCategories);
router.post('/categories', dsController.createCategory);
router.delete('/categories/:id', dsController.deleteCategory);

router.route('/topics').get(dsController.getTopics).post(dsController.createTopic);
router
  .route('/topics/:id')
  .get(dsController.getTopicDetail)
  .put(dsController.updateTopic)
  .delete(dsController.deleteTopic);

router.put('/topics/:topicId/notes', dsController.upsertNote);
router.post('/topics/:topicId/snippets', dsController.createSnippet);
router.put('/snippets/:snippetId', dsController.updateSnippet);
router.delete('/snippets/:snippetId', dsController.deleteSnippet);
router.post('/topics/:topicId/revise', dsController.recordRevision);

module.exports = router;
