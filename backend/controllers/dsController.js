const DataStructureCategory = require('../models/DataStructureCategory');
const DataStructureTopic = require('../models/DataStructureTopic');
const DataStructureNote = require('../models/DataStructureNote');
const DataStructureCodeSnippet = require('../models/DataStructureCodeSnippet');
const DataStructureRevision = require('../models/DataStructureRevision');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId, parseStringArray, sanitizeUrl } = require('../utils/validators');

const DEFAULT_CATEGORIES = [
  'Arrays',
  'Strings',
  'Linked Lists',
  'Stacks',
  'Queues',
  'Trees',
  'Binary Search Trees',
  'Graphs',
  'Hashing',
  'Heaps',
  'Recursion',
  'Searching',
  'Sorting',
];

const ensureDefaultCategories = async (userId) => {
  const count = await DataStructureCategory.countDocuments({ userId });
  if (count === 0) {
    const docs = DEFAULT_CATEGORIES.map((name, idx) => ({
      userId,
      name,
      isDefault: true,
      order: idx + 1,
    }));
    await DataStructureCategory.insertMany(docs, { ordered: false }).catch(() => {});
  }
  return DataStructureCategory.find({ userId }).sort({ order: 1, name: 1 });
};

// Categories
exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await ensureDefaultCategories(req.user._id);
  return sendSuccess(res, 200, 'Categories retrieved.', { categories });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) return sendError(res, 400, 'Category name is required.');

  const existing = await DataStructureCategory.findOne({
    userId: req.user._id,
    name: new RegExp(`^${name.trim()}$`, 'i'),
  });
  if (existing) return sendError(res, 409, 'Category already exists.');

  const count = await DataStructureCategory.countDocuments({ userId: req.user._id });
  const category = await DataStructureCategory.create({
    userId: req.user._id,
    name: name.trim(),
    description: description || '',
    isDefault: false,
    order: count + 1,
  });

  return sendSuccess(res, 201, 'Category created.', { category });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid category ID.');
  const cat = await DataStructureCategory.findOne({ _id: req.params.id, userId: req.user._id });
  if (!cat) return sendError(res, 404, 'Category not found.');

  const topicCount = await DataStructureTopic.countDocuments({ userId: req.user._id, categoryId: cat._id });
  if (topicCount > 0) {
    return sendError(res, 400, 'Cannot delete a category that still has topics.');
  }

  await DataStructureCategory.deleteOne({ _id: cat._id });
  return sendSuccess(res, 200, 'Category deleted.');
});

// Stats
exports.getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  await ensureDefaultCategories(userId);

  const topics = await DataStructureTopic.find({ userId }).lean();
  const categories = await DataStructureCategory.find({ userId }).sort({ order: 1 }).lean();

  const totalTopics = topics.length;
  const completedCount = topics.filter((t) => t.learningStatus === 'Completed').length;
  const learningCount = topics.filter((t) => t.learningStatus === 'Currently Learning').length;
  const revisionCount = topics.filter((t) => t.learningStatus === 'Need Revision').length;
  const notStartedCount = topics.filter((t) => t.learningStatus === 'Not Started').length;

  const overallProgress =
    totalTopics > 0
      ? Math.round(topics.reduce((acc, t) => acc + (t.completionPercentage || 0), 0) / totalTopics)
      : 0;

  const categoryProgress = categories.map((c) => {
    const catTopics = topics.filter((t) => String(t.categoryId) === String(c._id));
    const completed = catTopics.filter((t) => t.learningStatus === 'Completed').length;
    const avgPct =
      catTopics.length > 0
        ? Math.round(catTopics.reduce((s, t) => s + (t.completionPercentage || 0), 0) / catTopics.length)
        : 0;
    return {
      categoryId: c._id,
      name: c.name,
      total: catTopics.length,
      completed,
      progress: avgPct,
    };
  });

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  const overdueRevisions = topics
    .filter((t) => t.nextRevisionDate && new Date(t.nextRevisionDate) < startOfToday)
    .sort((a, b) => new Date(a.nextRevisionDate) - new Date(b.nextRevisionDate));

  const upcomingRevisions = topics
    .filter((t) => t.nextRevisionDate && new Date(t.nextRevisionDate) >= startOfToday)
    .sort((a, b) => new Date(a.nextRevisionDate) - new Date(b.nextRevisionDate))
    .slice(0, 8);

  return sendSuccess(res, 200, 'Data Structures stats retrieved.', {
    stats: {
      totalTopics,
      completedCount,
      learningCount,
      revisionCount,
      notStartedCount,
      overallProgress,
    },
    categoryProgress,
    overdueRevisions,
    upcomingRevisions,
  });
});

// Topics CRUD
exports.getTopics = asyncHandler(async (req, res) => {
  const { categoryId, learningStatus, studyDate, search } = req.query;
  const query = { userId: req.user._id };

  if (categoryId && categoryId !== 'All' && isValidObjectId(categoryId)) {
    query.categoryId = categoryId;
  }
  if (learningStatus && learningStatus !== 'All') {
    query.learningStatus = learningStatus;
  }
  if (studyDate) {
    const target = new Date(studyDate);
    if (!Number.isNaN(target.getTime())) {
      const s = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 0, 0, 0, 0);
      const e = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 23, 59, 59, 999);
      query.dateStudied = { $gte: s, $lte: e };
    }
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { topicName: regex },
      { categoryName: regex },
      { definition: regex },
      { detailedExplanation: regex },
      { personalNotes: regex },
      { importantPoints: regex },
    ];
  }

  const topics = await DataStructureTopic.find(query).sort({ updatedAt: -1 });
  return sendSuccess(res, 200, 'Topics retrieved.', { topics });
});

exports.getTopicDetail = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid topic ID.');
  const topic = await DataStructureTopic.findOne({ _id: req.params.id, userId: req.user._id });
  if (!topic) return sendError(res, 404, 'Topic not found.');

  const [note, snippets, revisions] = await Promise.all([
    DataStructureNote.findOne({ topicId: topic._id, userId: req.user._id }),
    DataStructureCodeSnippet.find({ topicId: topic._id, userId: req.user._id }).sort({ createdAt: -1 }),
    DataStructureRevision.find({ topicId: topic._id, userId: req.user._id }).sort({ revisedAt: -1 }),
  ]);

  return sendSuccess(res, 200, 'Topic detail retrieved.', {
    topic,
    note: note || { title: 'Study Notes', content: '', highlights: [], referenceUrls: [] },
    snippets,
    revisions,
  });
});

exports.createTopic = asyncHandler(async (req, res) => {
  const { topicName, categoryId } = req.body;
  if (!topicName || !topicName.trim() || !categoryId || !isValidObjectId(categoryId)) {
    return sendError(res, 400, 'Topic name and valid category are required.');
  }

  const category = await DataStructureCategory.findOne({ _id: categoryId, userId: req.user._id });
  if (!category) return sendError(res, 404, 'Category not found.');

  const status = req.body.learningStatus || 'Currently Learning';
  let pct = req.body.completionPercentage !== undefined ? Number(req.body.completionPercentage) : 25;
  if (status === 'Completed' && req.body.completionPercentage === undefined) pct = 100;
  if (status === 'Not Started' && req.body.completionPercentage === undefined) pct = 0;

  const topic = await DataStructureTopic.create({
    userId: req.user._id,
    categoryId: category._id,
    categoryName: category.name,
    topicName: topicName.trim(),
    definition: req.body.definition || '',
    detailedExplanation: req.body.detailedExplanation || '',
    personalNotes: req.body.personalNotes || '',
    importantPoints: req.body.importantPoints || '',
    realWorldExamples: req.body.realWorldExamples || '',
    algorithms: req.body.algorithms || '',
    advantages: req.body.advantages || '',
    disadvantages: req.body.disadvantages || '',
    applications: req.body.applications || '',
    dateStudied: req.body.dateStudied ? new Date(req.body.dateStudied) : new Date(),
    lastStudiedDate: new Date(),
    nextRevisionDate: req.body.nextRevisionDate ? new Date(req.body.nextRevisionDate) : null,
    learningStatus: status,
    completionPercentage: Math.min(100, Math.max(0, pct)),
  });

  return sendSuccess(res, 201, 'Topic created.', { topic });
});

exports.updateTopic = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid topic ID.');
  const topic = await DataStructureTopic.findOne({ _id: req.params.id, userId: req.user._id });
  if (!topic) return sendError(res, 404, 'Topic not found.');

  if (req.body.categoryId && isValidObjectId(req.body.categoryId)) {
    const cat = await DataStructureCategory.findOne({ _id: req.body.categoryId, userId: req.user._id });
    if (cat) {
      topic.categoryId = cat._id;
      topic.categoryName = cat.name;
    }
  }

  const fields = [
    'topicName', 'definition', 'detailedExplanation', 'personalNotes',
    'importantPoints', 'realWorldExamples', 'algorithms', 'advantages',
    'disadvantages', 'applications', 'learningStatus',
  ];
  for (const f of fields) {
    if (req.body[f] !== undefined) topic[f] = req.body[f];
  }

  if (req.body.completionPercentage !== undefined) {
    topic.completionPercentage = Math.min(100, Math.max(0, Number(req.body.completionPercentage) || 0));
  } else if (req.body.learningStatus === 'Completed') {
    topic.completionPercentage = 100;
  }

  if (req.body.dateStudied !== undefined) {
    topic.dateStudied = req.body.dateStudied ? new Date(req.body.dateStudied) : topic.dateStudied;
  }
  if (req.body.nextRevisionDate !== undefined) {
    topic.nextRevisionDate = req.body.nextRevisionDate ? new Date(req.body.nextRevisionDate) : null;
  }
  topic.lastStudiedDate = new Date();

  await topic.save();
  return sendSuccess(res, 200, 'Topic updated.', { topic });
});

exports.deleteTopic = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid topic ID.');
  const topic = await DataStructureTopic.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!topic) return sendError(res, 404, 'Topic not found.');

  await Promise.all([
    DataStructureNote.deleteMany({ topicId: topic._id, userId: req.user._id }),
    DataStructureCodeSnippet.deleteMany({ topicId: topic._id, userId: req.user._id }),
    DataStructureRevision.deleteMany({ topicId: topic._id, userId: req.user._id }),
  ]);

  return sendSuccess(res, 200, 'Topic and related notes/snippets deleted.');
});

// Notes (Auto-save upsert)
exports.upsertNote = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.topicId)) return sendError(res, 400, 'Invalid topic ID.');
  const topic = await DataStructureTopic.findOne({ _id: req.params.topicId, userId: req.user._id });
  if (!topic) return sendError(res, 404, 'Topic not found.');

  const highlights = req.body.highlights !== undefined ? parseStringArray(req.body.highlights) : undefined;
  const referenceUrls =
    req.body.referenceUrls !== undefined
      ? parseStringArray(req.body.referenceUrls).map(sanitizeUrl)
      : undefined;

  const updateData = {
    title: req.body.title || 'Study Notes',
    content: req.body.content !== undefined ? req.body.content : '',
  };
  if (highlights !== undefined) updateData.highlights = highlights;
  if (referenceUrls !== undefined) updateData.referenceUrls = referenceUrls;

  const note = await DataStructureNote.findOneAndUpdate(
    { userId: req.user._id, topicId: topic._id },
    { $set: updateData },
    { new: true, upsert: true }
  );

  return sendSuccess(res, 200, 'Notes saved.', { note });
});

// Code Snippets
exports.createSnippet = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.topicId)) return sendError(res, 400, 'Invalid topic ID.');
  const topic = await DataStructureTopic.findOne({ _id: req.params.topicId, userId: req.user._id });
  if (!topic) return sendError(res, 404, 'Topic not found.');

  const { codeTitle, codeSnippet } = req.body;
  if (!codeTitle || !codeTitle.trim() || !codeSnippet) {
    return sendError(res, 400, 'Code title and code snippet are required.');
  }

  const snippet = await DataStructureCodeSnippet.create({
    userId: req.user._id,
    topicId: topic._id,
    codeTitle: codeTitle.trim(),
    language: req.body.language || 'Python',
    codeSnippet,
    codeExplanation: req.body.codeExplanation || '',
    sampleInput: req.body.sampleInput || '',
    expectedOutput: req.body.expectedOutput || '',
    timeComplexity: req.body.timeComplexity || '',
    spaceComplexity: req.body.spaceComplexity || '',
  });

  return sendSuccess(res, 201, 'Code snippet added.', { snippet });
});

exports.updateSnippet = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.snippetId)) return sendError(res, 400, 'Invalid snippet ID.');
  const snippet = await DataStructureCodeSnippet.findOne({
    _id: req.params.snippetId,
    userId: req.user._id,
  });
  if (!snippet) return sendError(res, 404, 'Code snippet not found.');

  const fields = [
    'codeTitle', 'language', 'codeSnippet', 'codeExplanation',
    'sampleInput', 'expectedOutput', 'timeComplexity', 'spaceComplexity',
  ];
  for (const f of fields) {
    if (req.body[f] !== undefined) snippet[f] = req.body[f];
  }

  await snippet.save();
  return sendSuccess(res, 200, 'Code snippet updated.', { snippet });
});

exports.deleteSnippet = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.snippetId)) return sendError(res, 400, 'Invalid snippet ID.');
  const snippet = await DataStructureCodeSnippet.findOneAndDelete({
    _id: req.params.snippetId,
    userId: req.user._id,
  });
  if (!snippet) return sendError(res, 404, 'Code snippet not found.');
  return sendSuccess(res, 200, 'Code snippet deleted.');
});

// Revisions
exports.recordRevision = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.topicId)) return sendError(res, 400, 'Invalid topic ID.');
  const topic = await DataStructureTopic.findOne({ _id: req.params.topicId, userId: req.user._id });
  if (!topic) return sendError(res, 404, 'Topic not found.');

  const nextRevDate = req.body.nextRevisionDate ? new Date(req.body.nextRevisionDate) : null;
  const revision = await DataStructureRevision.create({
    userId: req.user._id,
    topicId: topic._id,
    revisedAt: new Date(),
    revisionNotes: req.body.revisionNotes || '',
    nextRevisionDate: nextRevDate,
  });

  topic.lastStudiedDate = new Date();
  topic.nextRevisionDate = nextRevDate;
  if (req.body.learningStatus) {
    topic.learningStatus = req.body.learningStatus;
    if (req.body.learningStatus === 'Completed') topic.completionPercentage = 100;
  } else if (topic.learningStatus === 'Need Revision') {
    topic.learningStatus = 'Completed';
    topic.completionPercentage = 100;
  }
  await topic.save();

  return sendSuccess(res, 201, 'Topic marked as revised.', { revision, topic });
});
