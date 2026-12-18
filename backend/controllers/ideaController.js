const Idea = require('../models/Idea');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId, parseStringArray, sanitizeUrl } = require('../utils/validators');
const { safeUnlink } = require('../config/upload');

exports.getIdeas = asyncHandler(async (req, res) => {
  const { status, priority, category, favorite, search } = req.query;
  const query = { user: req.user._id };

  if (status && status !== 'All') query.status = status;
  if (priority && priority !== 'All') query.priority = priority;
  if (category && category !== 'All') query.category = category;
  if (favorite === 'true') query.isFavorite = true;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { description: regex }, { category: regex }, { tags: regex }];
  }

  const ideas = await Idea.find(query)
    .populate('relatedProject', 'name status')
    .sort({ isFavorite: -1, updatedAt: -1 });
  return sendSuccess(res, 200, 'Ideas retrieved.', { ideas });
});

exports.getIdeaById = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid idea ID.');
  const idea = await Idea.findOne({ _id: req.params.id, user: req.user._id }).populate(
    'relatedProject',
    'name status'
  );
  if (!idea) return sendError(res, 404, 'Idea not found.');
  return sendSuccess(res, 200, 'Idea retrieved.', { idea });
});

exports.createIdea = asyncHandler(async (req, res) => {
  const { title } = req.body;
  if (!title || !title.trim()) {
    return sendError(res, 400, 'Idea title is required.');
  }

  const referenceLinks = parseStringArray(req.body.referenceLinks).map(sanitizeUrl);

  const idea = await Idea.create({
    user: req.user._id,
    title: title.trim(),
    description: req.body.description || '',
    category: req.body.category || 'General',
    createdDate: req.body.createdDate || new Date(),
    relatedProject: req.body.relatedProject && isValidObjectId(req.body.relatedProject) ? req.body.relatedProject : null,
    referenceLinks,
    priority: req.body.priority || 'Medium',
    tags: parseStringArray(req.body.tags),
    status: req.body.status || 'New',
    isFavorite: Boolean(req.body.isFavorite),
  });

  await idea.populate('relatedProject', 'name status');
  return sendSuccess(res, 201, 'Idea saved successfully.', { idea });
});

exports.updateIdea = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid idea ID.');
  const idea = await Idea.findOne({ _id: req.params.id, user: req.user._id });
  if (!idea) return sendError(res, 404, 'Idea not found.');

  for (const f of ['title', 'description', 'category', 'priority', 'status']) {
    if (req.body[f] !== undefined) idea[f] = req.body[f];
  }
  if (req.body.isFavorite !== undefined) idea.isFavorite = Boolean(req.body.isFavorite);
  if (req.body.tags !== undefined) idea.tags = parseStringArray(req.body.tags);
  if (req.body.referenceLinks !== undefined) {
    idea.referenceLinks = parseStringArray(req.body.referenceLinks).map(sanitizeUrl);
  }
  if (req.body.relatedProject !== undefined) {
    idea.relatedProject =
      req.body.relatedProject && isValidObjectId(req.body.relatedProject) ? req.body.relatedProject : null;
  }

  await idea.save();
  await idea.populate('relatedProject', 'name status');
  return sendSuccess(res, 200, 'Idea updated successfully.', { idea });
});

exports.toggleFavorite = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid idea ID.');
  const idea = await Idea.findOne({ _id: req.params.id, user: req.user._id });
  if (!idea) return sendError(res, 404, 'Idea not found.');

  idea.isFavorite = !idea.isFavorite;
  await idea.save();
  return sendSuccess(res, 200, 'Favorite status updated.', { idea });
});

exports.deleteIdea = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid idea ID.');
  const idea = await Idea.findOne({ _id: req.params.id, user: req.user._id });
  if (!idea) return sendError(res, 404, 'Idea not found.');

  idea.attachments?.forEach((a) => safeUnlink(a.storagePath));
  await Idea.deleteOne({ _id: idea._id });
  return sendSuccess(res, 200, 'Idea deleted successfully.');
});
