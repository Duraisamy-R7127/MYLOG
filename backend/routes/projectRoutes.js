const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const { createUploader } = require('../config/upload');

const uploadThumb = createUploader('images');

router.use(protect);

router.route('/').get(projectController.getProjects).post(projectController.createProject);
router
  .route('/:id')
  .get(projectController.getProjectById)
  .put(projectController.updateProject)
  .delete(projectController.deleteProject);

router.post('/:id/thumbnail', uploadThumb.single('thumbnail'), projectController.uploadThumbnail);
router.get('/:id/thumbnail', projectController.getThumbnail);

router.post('/:id/levels', projectController.addLevel);
router.put('/:id/levels/reorder', projectController.reorderLevels);
router.put('/:id/levels/:levelId', projectController.updateLevel);
router.delete('/:id/levels/:levelId', projectController.deleteLevel);

router.post('/:id/levels/:levelId/tasks', projectController.addLevelTask);
router.put('/:id/levels/:levelId/tasks/:taskId', projectController.updateLevelTask);
router.delete('/:id/levels/:levelId/tasks/:taskId', projectController.deleteLevelTask);

module.exports = router;
