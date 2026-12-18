const LeetCodeProblem = require('../models/LeetCodeProblem');
const { sendSuccess, sendError, asyncHandler } = require('../utils/response');
const { isValidObjectId, sanitizeUrl } = require('../utils/validators');

exports.getProblems = asyncHandler(async (req, res) => {
  const { search, difficulty, topic, language, solvedDate, sort } = req.query;
  const query = { userId: req.user._id };

  if (difficulty && difficulty !== 'All') query.difficulty = difficulty;
  if (topic && topic !== 'All') query.topic = topic;
  if (language && language !== 'All') query.language = language;

  if (solvedDate) {
    const target = new Date(solvedDate);
    if (!Number.isNaN(target.getTime())) {
      const start = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 0, 0, 0, 0);
      const end = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 23, 59, 59, 999);
      query.solvedDate = { $gte: start, $lte: end };
    }
  }

  if (search && search.trim()) {
    const term = search.trim();
    const num = Number(term);
    if (!Number.isNaN(num) && Number.isInteger(num)) {
      query.$or = [
        { problemNumber: num },
        { problemName: new RegExp(term, 'i') },
      ];
    } else {
      query.problemName = new RegExp(term, 'i');
    }
  }

  let sortObj = { solvedDate: -1, createdAt: -1 };
  if (sort === 'number_asc') sortObj = { problemNumber: 1 };
  else if (sort === 'number_desc') sortObj = { problemNumber: -1 };
  else if (sort === 'date_asc') sortObj = { solvedDate: 1 };
  else if (sort === 'difficulty') sortObj = { difficulty: 1, problemNumber: 1 };

  const problems = await LeetCodeProblem.find(query).sort(sortObj);
  return sendSuccess(res, 200, 'LeetCode problems retrieved.', { problems });
});

exports.getProblemById = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid problem ID.');
  const problem = await LeetCodeProblem.findOne({ _id: req.params.id, userId: req.user._id });
  if (!problem) return sendError(res, 404, 'Problem not found.');
  return sendSuccess(res, 200, 'Problem retrieved.', { problem });
});

exports.createProblem = asyncHandler(async (req, res) => {
  const { problemNumber, problemName, difficulty, topic, language, solvedDate } = req.body;

  if (!problemNumber || !problemName || !problemName.trim()) {
    return sendError(res, 400, 'Problem number and problem name are required.');
  }

  const num = Number(problemNumber);
  if (!Number.isInteger(num) || num < 1) {
    return sendError(res, 400, 'Problem number must be a positive integer.');
  }

  const duplicate = await LeetCodeProblem.findOne({
    userId: req.user._id,
    problemNumber: num,
  });
  if (duplicate) {
    return sendError(res, 409, `LeetCode problem #${num} is already in your log.`);
  }

  const problem = await LeetCodeProblem.create({
    userId: req.user._id,
    problemNumber: num,
    problemName: problemName.trim(),
    difficulty: difficulty || 'Easy',
    topic: topic || 'Array',
    language: language || 'Python',
    solvedDate: solvedDate ? new Date(solvedDate) : new Date(),
    problemUrl: sanitizeUrl(req.body.problemUrl),
    notes: req.body.notes || '',
    timeComplexity: req.body.timeComplexity || '',
    spaceComplexity: req.body.spaceComplexity || '',
  });

  return sendSuccess(res, 201, 'LeetCode problem added.', { problem });
});

exports.updateProblem = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid problem ID.');
  const problem = await LeetCodeProblem.findOne({ _id: req.params.id, userId: req.user._id });
  if (!problem) return sendError(res, 404, 'Problem not found.');

  if (req.body.problemNumber !== undefined) {
    const num = Number(req.body.problemNumber);
    if (!Number.isInteger(num) || num < 1) {
      return sendError(res, 400, 'Problem number must be a positive integer.');
    }
    if (num !== problem.problemNumber) {
      const dup = await LeetCodeProblem.findOne({
        userId: req.user._id,
        problemNumber: num,
        _id: { $ne: problem._id },
      });
      if (dup) {
        return sendError(res, 409, `LeetCode problem #${num} is already in your log.`);
      }
      problem.problemNumber = num;
    }
  }

  const fields = ['problemName', 'difficulty', 'topic', 'language', 'notes', 'timeComplexity', 'spaceComplexity'];
  for (const f of fields) {
    if (req.body[f] !== undefined) problem[f] = req.body[f];
  }
  if (req.body.solvedDate !== undefined) {
    problem.solvedDate = new Date(req.body.solvedDate);
  }
  if (req.body.problemUrl !== undefined) {
    problem.problemUrl = sanitizeUrl(req.body.problemUrl);
  }

  await problem.save();
  return sendSuccess(res, 200, 'LeetCode problem updated.', { problem });
});

exports.deleteProblem = asyncHandler(async (req, res) => {
  if (!isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid problem ID.');
  const problem = await LeetCodeProblem.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!problem) return sendError(res, 404, 'Problem not found.');
  return sendSuccess(res, 200, 'LeetCode problem deleted.');
});

exports.getStats = asyncHandler(async (req, res) => {
  const problems = await LeetCodeProblem.find({ userId: req.user._id })
    .sort({ solvedDate: -1, createdAt: -1 })
    .lean();

  const totalSolved = problems.length;
  const easyCount = problems.filter((p) => p.difficulty === 'Easy').length;
  const mediumCount = problems.filter((p) => p.difficulty === 'Medium').length;
  const hardCount = problems.filter((p) => p.difficulty === 'Hard').length;

  // Topic-wise statistics
  const topicMap = {};
  for (const p of problems) {
    topicMap[p.topic] = (topicMap[p.topic] || 0) + 1;
  }
  const topicStats = Object.entries(topicMap)
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count);

  // Calendar map (YYYY-MM-DD -> count)
  const calendarMap = {};
  for (const p of problems) {
    const key = new Date(p.solvedDate).toISOString().slice(0, 10);
    calendarMap[key] = (calendarMap[key] || 0) + 1;
  }

  // Weekly activity (last 7 days)
  const now = new Date();
  const weeklyActivity = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    weeklyActivity.push({
      date: key,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      count: calendarMap[key] || 0,
    });
  }

  // Monthly activity (last 6 months)
  const monthlyActivity = [];
  for (let i = 5; i >= 0; i--) {
    const mDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = mDate.getFullYear();
    const month = mDate.getMonth();
    const count = problems.filter((p) => {
      const sd = new Date(p.solvedDate);
      return sd.getFullYear() === year && sd.getMonth() === month;
    }).length;
    monthlyActivity.push({
      month: mDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      count,
    });
  }

  return sendSuccess(res, 200, 'LeetCode stats retrieved.', {
    stats: {
      totalSolved,
      easyCount,
      mediumCount,
      hardCount,
    },
    topicStats,
    weeklyActivity,
    monthlyActivity,
    calendarMap,
    recentSolved: problems.slice(0, 5),
  });
});
