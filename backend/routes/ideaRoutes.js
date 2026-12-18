const express = require('express');
const router = express.Router();
const ideaController = require('../controllers/ideaController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/').get(ideaController.getIdeas).post(ideaController.createIdea);
router.route('/:id').get(ideaController.getIdeaById).put(ideaController.updateIdea).delete(ideaController.deleteIdea);
router.patch('/:id/favorite', ideaController.toggleFavorite);

module.exports = router;
