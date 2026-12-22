const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_jwt_secret_for_mylog_integration_suite_12345';
process.env.INITIAL_PIN = '2468';
process.env.NODE_ENV = 'test';

const app = require('../app');

let mongod;
let authToken;

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('PIN-only Auth: status, initial PIN login, wrong PIN rejection, and /me', async () => {
  const statusRes = await request(app).get('/api/pin/status');
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.body.data.pinEnabled, true);
  assert.equal(statusRes.body.data.pinLength, 4);

  const badLogin = await request(app).post('/api/pin/login').send({ pin: '0000' });
  assert.equal(badLogin.status, 401);
  assert.equal(badLogin.body.message, 'Incorrect PIN. Please try again.');

  const goodLogin = await request(app).post('/api/pin/login').send({ pin: '2468' });
  assert.equal(goodLogin.status, 200);
  assert.ok(goodLogin.body.data.token);
  authToken = goodLogin.body.data.token;

  const me = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.pinEnabled, true);
  assert.equal(me.body.data.user.pinHash, undefined);
  assert.equal(me.body.data.user.password, undefined);
});

test('PIN Management: verify, change, disable, and re-enable', async () => {
  const verifyBad = await request(app)
    .post('/api/pin/verify')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ pin: '9999' });
  assert.equal(verifyBad.status, 401);
  assert.equal(verifyBad.body.message, 'Incorrect PIN. Please try again.');

  const verifyGood = await request(app)
    .post('/api/pin/verify')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ pin: '2468' });
  assert.equal(verifyGood.status, 200);
  assert.equal(verifyGood.body.data.unlocked, true);

  const change = await request(app)
    .put('/api/pin/change')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ currentPin: '2468', newPin: '1357', confirmNewPin: '1357' });
  assert.equal(change.status, 200);

  const disableBad = await request(app)
    .post('/api/pin/disable')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ pin: '2468' });
  assert.equal(disableBad.status, 401);

  const disableGood = await request(app)
    .post('/api/pin/disable')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ pin: '1357' });
  assert.equal(disableGood.status, 200);
  assert.equal(disableGood.body.data.user.pinEnabled, false);

  const reEnable = await request(app)
    .post('/api/pin/setup')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ pin: '2468', confirmPin: '2468', autoLockMinutes: 10 });
  assert.equal(reEnable.status, 200);
  assert.equal(reEnable.body.data.user.pinEnabled, true);
});

test('Tasks CRUD and completion', async () => {
  const futureDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const created = await request(app)
    .post('/api/tasks')
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      title: 'Finish OS Assignment',
      taskDate: futureDate,
      startTime: '09:00',
      endTime: '23:00',
      priority: 'High',
    });
  assert.equal(created.status, 201);
  const taskId = created.body.data.task._id;

  const updated = await request(app)
    .put(`/api/tasks/${taskId}`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({ status: 'Completed' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.task.status, 'Completed');
});

test('Hackathons & multi-round management', async () => {
  const h = await request(app)
    .post('/api/hackathons')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ name: 'Smart India Hackathon', organizer: 'MoE', status: 'Registered' });
  assert.equal(h.status, 201);
  const hackId = h.body.data.hackathon._id;

  const r1 = await request(app)
    .post(`/api/hackathons/${hackId}/rounds`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({ roundNumber: 1, roundName: 'Idea Submission' });
  assert.equal(r1.status, 201);
  assert.equal(r1.body.data.hackathon.rounds.length, 1);
});

test('Projects, levels, tasks, and automatic progress calculation', async () => {
  const p = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ name: 'MyLog App', useDefaultLevels: true });
  assert.equal(p.status, 201);
  assert.equal(p.body.data.project.levels.length, 7);
  const projId = p.body.data.project._id;
  const levelId = p.body.data.project.levels[0]._id;

  const addTask = await request(app)
    .post(`/api/projects/${projId}/levels/${levelId}/tasks`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({ title: 'Design schema', completed: true });
  assert.equal(addTask.status, 201);
  assert.equal(addTask.body.data.project.levels[0].progressPercentage, 100);
  assert.ok(addTask.body.data.project.overallProgress > 0);
});

test('Ideas, Files, Resumes, and Dashboard stats', async () => {
  const idea = await request(app)
    .post('/api/ideas')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ title: 'AI Study Buddy', priority: 'High' });
  assert.equal(idea.status, 201);

  const fileUpload = await request(app)
    .post('/api/files')
    .set('Authorization', `Bearer ${authToken}`)
    .field('fileName', 'Notes.pdf')
    .attach('file', Buffer.from('%PDF-1.4 test content'), 'notes.pdf');
  assert.equal(fileUpload.status, 201);
  const fileId = fileUpload.body.data.file._id;

  const fileDownload = await request(app)
    .get(`/api/files/${fileId}/download`)
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(fileDownload.status, 200);
  assert.ok(fileDownload.headers['content-disposition'].includes('attachment'));

  const filePreview = await request(app)
    .get(`/api/files/${fileId}/preview`)
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(filePreview.status, 200);
  assert.equal(filePreview.headers['x-frame-options'], undefined);

  const resume1 = await request(app)
    .post('/api/resumes')
    .set('Authorization', `Bearer ${authToken}`)
    .field('title', 'SWE Resume')
    .field('version', 'v1.0')
    .attach('file', Buffer.from('%PDF-1.4 resume'), 'resume.pdf');
  assert.equal(resume1.status, 201);
  assert.equal(resume1.body.data.resume.isPrimary, true);
  const resumeId = resume1.body.data.resume._id;

  const resumeDownload = await request(app)
    .get(`/api/resumes/${resumeId}/download`)
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(resumeDownload.status, 200);

  const resumePreview = await request(app)
    .get(`/api/resumes/${resumeId}/preview`)
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(resumePreview.status, 200);
  assert.equal(resumePreview.headers['x-frame-options'], undefined);

  // Upload second (non-primary) resume and verify both preview & download work
  const resume2 = await request(app)
    .post('/api/resumes')
    .set('Authorization', `Bearer ${authToken}`)
    .field('title', 'ML Resume')
    .field('version', 'v2.0')
    .field('isPrimary', 'false')
    .attach('file', Buffer.from('%PDF-1.4 resume2'), 'resume2.pdf');
  assert.equal(resume2.status, 201);
  assert.equal(resume2.body.data.resume.isPrimary, false);
  const resume2Id = resume2.body.data.resume._id;

  const r2Download = await request(app)
    .get(`/api/resumes/${resume2Id}/download`)
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(r2Download.status, 200);

  const r2Preview = await request(app)
    .get(`/api/resumes/${resume2Id}/preview`)
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(r2Preview.status, 200);

  const stats = await request(app)
    .get('/api/dashboard/stats')
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(stats.status, 200);
  assert.equal(stats.body.data.stats.totalTasks, 1);
  assert.equal(stats.body.data.stats.completedTasks, 1);
  assert.equal(stats.body.data.stats.totalIdeas, 1);
});

test('LeetCode Tracker: CRUD, duplicate prevention, filters, and stats', async () => {
  const p1 = await request(app)
    .post('/api/leetcode')
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      problemNumber: 1,
      problemName: 'Two Sum',
      difficulty: 'Easy',
      topic: 'Array',
      language: 'Python',
      problemUrl: 'https://leetcode.com/problems/two-sum/',
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(n)',
      notes: 'Use hash map for O(n) lookup.',
    });
  assert.equal(p1.status, 201);
  const id1 = p1.body.data.problem._id;

  // Prevent duplicate problemNumber for same user
  const dup = await request(app)
    .post('/api/leetcode')
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      problemNumber: 1,
      problemName: 'Two Sum Duplicate',
      difficulty: 'Easy',
    });
  assert.equal(dup.status, 409);

  // Add second problem
  const p2 = await request(app)
    .post('/api/leetcode')
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      problemNumber: 200,
      problemName: 'Number of Islands',
      difficulty: 'Medium',
      topic: 'Graph',
      language: 'C++',
    });
  assert.equal(p2.status, 201);

  // Search by number
  const searchRes = await request(app)
    .get('/api/leetcode?search=200')
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.data.problems.length, 1);
  assert.equal(searchRes.body.data.problems[0].problemName, 'Number of Islands');

  // Edit problem 1
  const upd = await request(app)
    .put(`/api/leetcode/${id1}`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({ language: 'JavaScript' });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.data.problem.language, 'JavaScript');

  // Stats check
  const lcStats = await request(app)
    .get('/api/leetcode/stats')
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(lcStats.status, 200);
  assert.equal(lcStats.body.data.stats.totalSolved, 2);
  assert.equal(lcStats.body.data.stats.easyCount, 1);
  assert.equal(lcStats.body.data.stats.mediumCount, 1);

  // Delete problem 1
  const del = await request(app)
    .delete(`/api/leetcode/${id1}`)
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(del.status, 200);
});

test('Data Structures Notebook: default categories, topic CRUD, notes, snippets, revisions, and stats', async () => {
  // 13 default categories seeded automatically
  const catRes = await request(app)
    .get('/api/data-structures/categories')
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(catRes.status, 200);
  assert.equal(catRes.body.data.categories.length, 13);
  const arraysCatId = catRes.body.data.categories[0]._id;

  // Custom category
  const customCat = await request(app)
    .post('/api/data-structures/categories')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ name: 'Tries' });
  assert.equal(customCat.status, 201);

  // Create topic
  const topicRes = await request(app)
    .post('/api/data-structures/topics')
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      topicName: 'Kadane Algorithm',
      categoryId: arraysCatId,
      definition: 'Maximum subarray sum in O(n).',
      learningStatus: 'Currently Learning',
      completionPercentage: 50,
    });
  assert.equal(topicRes.status, 201);
  const topicId = topicRes.body.data.topic._id;

  // Save study notes (auto-save endpoint)
  const noteRes = await request(app)
    .put(`/api/data-structures/topics/${topicId}/notes`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({ content: '## Key Idea\nReset currentSum when < 0', referenceUrls: 'https://cp-algorithms.com' });
  assert.equal(noteRes.status, 200);

  // Add code snippet
  const snipRes = await request(app)
    .post(`/api/data-structures/topics/${topicId}/snippets`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      codeTitle: 'Kadane Python',
      language: 'Python',
      codeSnippet: 'def maxSubArray(nums):\n    return max(nums)',
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(1)',
    });
  assert.equal(snipRes.status, 201);

  // Record revision
  const revRes = await request(app)
    .post(`/api/data-structures/topics/${topicId}/revise`)
    .set('Authorization', `Bearer ${authToken}`)
    .send({ revisionNotes: 'Reviewed edge case with all negative numbers', learningStatus: 'Completed' });
  assert.equal(revRes.status, 201);
  assert.equal(revRes.body.data.topic.learningStatus, 'Completed');
  assert.equal(revRes.body.data.topic.completionPercentage, 100);

  // Fetch topic detail & stats
  const detail = await request(app)
    .get(`/api/data-structures/topics/${topicId}`)
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.snippets.length, 1);
  assert.equal(detail.body.data.revisions.length, 1);

  const dsStats = await request(app)
    .get('/api/data-structures/stats')
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(dsStats.status, 200);
  assert.equal(dsStats.body.data.stats.totalTopics, 1);
  assert.equal(dsStats.body.data.stats.completedCount, 1);

  // Delete topic
  const delTopic = await request(app)
    .delete(`/api/data-structures/topics/${topicId}`)
    .set('Authorization', `Bearer ${authToken}`);
  assert.equal(delTopic.status, 200);
});
