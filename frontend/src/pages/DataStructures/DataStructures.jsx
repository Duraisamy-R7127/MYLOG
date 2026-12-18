import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  ArrowLeft,
  Edit2,
  Trash2,
  Code2,
  Copy,
  Check,
  FileText,
  History,
  Bell,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Save,
} from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate, formatDateTime, toInputDate } from '../../utils/formatters';

const STATUSES = ['Not Started', 'Currently Learning', 'Completed', 'Need Revision'];
const LANGUAGES = ['Python', 'Java', 'C', 'C++', 'JavaScript'];

const EMPTY_TOPIC = {
  topicName: '',
  categoryId: '',
  definition: '',
  detailedExplanation: '',
  personalNotes: '',
  importantPoints: '',
  realWorldExamples: '',
  algorithms: '',
  advantages: '',
  disadvantages: '',
  applications: '',
  dateStudied: new Date().toISOString().slice(0, 10),
  nextRevisionDate: '',
  learningStatus: 'Currently Learning',
  completionPercentage: 25,
};

const EMPTY_SNIPPET = {
  codeTitle: '',
  language: 'Python',
  codeSnippet: '',
  codeExplanation: '',
  sampleInput: '',
  expectedOutput: '',
  timeComplexity: '',
  spaceComplexity: '',
};

const getDsStatusBadge = (status) => {
  if (status === 'Completed') return 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]';
  if (status === 'Currently Learning') return 'bg-[#F3E8FF] text-[#6B21A8] border-[#D8B4FE]';
  if (status === 'Need Revision') return 'bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]';
  return 'bg-white text-slate-600 border-sky-200';
};

// Lightweight tokenizer for syntax-highlighted code display
const highlightLine = (line) => {
  const keywords =
    /\b(def|class|return|if|else|elif|for|while|in|import|from|public|private|static|void|int|float|double|boolean|String|let|const|var|function|async|await|struct|include|using|namespace|std|new|null|None|True|False|true|false)\b/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  while ((match = keywords.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: line.slice(lastIndex, match.index), type: 'plain' });
    }
    parts.push({ text: match[0], type: 'kw' });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < line.length) {
    parts.push({ text: line.slice(lastIndex), type: 'plain' });
  }
  return parts.map((p, i) =>
    p.type === 'kw' ? (
      <span key={i} className="text-[#7E22CE] font-bold">
        {p.text}
      </span>
    ) : (
      <span key={i}>{p.text}</span>
    )
  );
};

const DataStructures = () => {
  const [categories, setCategories] = useState([]);
  const [topics, setTopics] = useState([]);
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [studyDateFilter, setStudyDateFilter] = useState('');
  const [search, setSearch] = useState('');

  // Topic CRUD Modal
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [topicForm, setTopicForm] = useState(EMPTY_TOPIC);
  const [savingTopic, setSavingTopic] = useState(false);

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', description: '' });

  // Selected Topic Notebook
  const [detailData, setDetailData] = useState(null); // { topic, note, snippets, revisions }
  const [notebookTab, setNotebookTab] = useState('overview');

  // Auto-save Study Notes
  const [noteForm, setNoteForm] = useState({ title: 'Study Notes', content: '', referenceUrls: '' });
  const [noteSaveState, setNoteSaveState] = useState('Saved'); // 'Saved' | 'Saving...' | 'Unsaved'
  const autoSaveTimerRef = useRef(null);

  // Code Snippet Modal
  const [snippetModalOpen, setSnippetModalOpen] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState(null);
  const [snippetForm, setSnippetForm] = useState(EMPTY_SNIPPET);
  const [copiedId, setCopiedId] = useState(null);

  // Revision Form
  const [revForm, setRevForm] = useState({
    revisionNotes: '',
    nextRevisionDate: '',
    learningStatus: 'Completed',
  });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedCategory !== 'All') params.categoryId = selectedCategory;
      if (statusFilter !== 'All') params.learningStatus = statusFilter;
      if (studyDateFilter) params.studyDate = studyDateFilter;
      if (search.trim()) params.search = search.trim();

      const [catRes, topicsRes, statsRes] = await Promise.all([
        api.get('/data-structures/categories'),
        api.get('/data-structures/topics', { params }),
        api.get('/data-structures/stats'),
      ]);
      setCategories(catRes.data.data.categories || []);
      setTopics(topicsRes.data.data.topics || []);
      setStatsData(statsRes.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load Data Structures notebook.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, statusFilter, studyDateFilter, search]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openTopicDetail = async (topicId) => {
    try {
      const { data } = await api.get(`/data-structures/topics/${topicId}`);
      const d = data.data;
      setDetailData(d);
      setNoteForm({
        title: d.note?.title || 'Study Notes',
        content: d.note?.content || '',
        referenceUrls: (d.note?.referenceUrls || []).join(', '),
      });
      setNoteSaveState('Saved');
      setNotebookTab('overview');
    } catch {
      toast.error('Failed to open topic notebook.');
    }
  };

  const openCreateTopic = () => {
    setEditingTopic(null);
    setTopicForm({
      ...EMPTY_TOPIC,
      categoryId:
        selectedCategory !== 'All' ? selectedCategory : categories[0]?._id || '',
    });
    setTopicModalOpen(true);
  };

  const openEditTopic = (t) => {
    setEditingTopic(t);
    setTopicForm({
      topicName: t.topicName || '',
      categoryId: t.categoryId || categories[0]?._id || '',
      definition: t.definition || '',
      detailedExplanation: t.detailedExplanation || '',
      personalNotes: t.personalNotes || '',
      importantPoints: t.importantPoints || '',
      realWorldExamples: t.realWorldExamples || '',
      algorithms: t.algorithms || '',
      advantages: t.advantages || '',
      disadvantages: t.disadvantages || '',
      applications: t.applications || '',
      dateStudied: toInputDate(t.dateStudied),
      nextRevisionDate: toInputDate(t.nextRevisionDate),
      learningStatus: t.learningStatus || 'Currently Learning',
      completionPercentage: t.completionPercentage ?? 25,
    });
    setTopicModalOpen(true);
  };

  const handleSaveTopic = async (e) => {
    e.preventDefault();
    if (!topicForm.topicName.trim() || !topicForm.categoryId) {
      toast.error('Topic name and category are required.');
      return;
    }
    setSavingTopic(true);
    try {
      if (editingTopic) {
        const { data } = await api.put(`/data-structures/topics/${editingTopic._id}`, topicForm);
        toast.success('Topic updated.');
        if (detailData?.topic?._id === editingTopic._id) {
          setDetailData((prev) => ({ ...prev, topic: data.data.topic }));
        }
      } else {
        await api.post('/data-structures/topics', topicForm);
        toast.success('Topic saved to your notebook!');
      }
      setTopicModalOpen(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save topic.');
    } finally {
      setSavingTopic(false);
    }
  };

  const handleDeleteTopic = async (id) => {
    if (!window.confirm('Delete this topic, its notes, and all code snippets?')) return;
    try {
      await api.delete(`/data-structures/topics/${id}`);
      toast.success('Topic deleted.');
      if (detailData?.topic?._id === id) setDetailData(null);
      fetchAll();
    } catch {
      toast.error('Failed to delete topic.');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    try {
      await api.post('/data-structures/categories', catForm);
      toast.success('Custom category added.');
      setCatForm({ name: '', description: '' });
      setCatModalOpen(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create category.');
    }
  };

  // Safe Debounced Auto-Save for Study Notes
  const triggerNoteAutoSave = (nextNote) => {
    setNoteForm(nextNote);
    setNoteSaveState('Unsaved');
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    const topicId = detailData?.topic?._id;
    if (!topicId) return;

    autoSaveTimerRef.current = setTimeout(async () => {
      setNoteSaveState('Saving...');
      try {
        const { data } = await api.put(`/data-structures/topics/${topicId}/notes`, nextNote);
        setDetailData((prev) => (prev ? { ...prev, note: data.data.note } : prev));
        setNoteSaveState('Saved');
      } catch {
        setNoteSaveState('Unsaved');
      }
    }, 900);
  };

  const handleManualNoteSave = async () => {
    if (!detailData?.topic?._id) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    setNoteSaveState('Saving...');
    try {
      const { data } = await api.put(`/data-structures/topics/${detailData.topic._id}/notes`, noteForm);
      setDetailData((prev) => (prev ? { ...prev, note: data.data.note } : prev));
      setNoteSaveState('Saved');
      toast.success('Study notes saved.');
    } catch {
      setNoteSaveState('Unsaved');
      toast.error('Failed to save notes.');
    }
  };

  const insertNoteTemplate = (snippetText) => {
    const next = {
      ...noteForm,
      content: noteForm.content ? `${noteForm.content}\n${snippetText}` : snippetText,
    };
    triggerNoteAutoSave(next);
  };

  // Code Snippets
  const openAddSnippet = () => {
    setEditingSnippet(null);
    setSnippetForm(EMPTY_SNIPPET);
    setSnippetModalOpen(true);
  };

  const openEditSnippet = (s) => {
    setEditingSnippet(s);
    setSnippetForm({
      codeTitle: s.codeTitle || '',
      language: s.language || 'Python',
      codeSnippet: s.codeSnippet || '',
      codeExplanation: s.codeExplanation || '',
      sampleInput: s.sampleInput || '',
      expectedOutput: s.expectedOutput || '',
      timeComplexity: s.timeComplexity || '',
      spaceComplexity: s.spaceComplexity || '',
    });
    setSnippetModalOpen(true);
  };

  const handleSaveSnippet = async (e) => {
    e.preventDefault();
    if (!snippetForm.codeTitle.trim() || !snippetForm.codeSnippet.trim()) {
      toast.error('Code title and snippet are required.');
      return;
    }
    try {
      if (editingSnippet) {
        await api.put(`/data-structures/snippets/${editingSnippet._id}`, snippetForm);
        toast.success('Code snippet updated.');
      } else {
        await api.post(`/data-structures/topics/${detailData.topic._id}/snippets`, snippetForm);
        toast.success('Code snippet saved.');
      }
      setSnippetModalOpen(false);
      openTopicDetail(detailData.topic._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save code snippet.');
    }
  };

  const handleDeleteSnippet = async (snippetId) => {
    if (!window.confirm('Delete this code snippet?')) return;
    try {
      await api.delete(`/data-structures/snippets/${snippetId}`);
      toast.success('Snippet deleted.');
      openTopicDetail(detailData.topic._id);
    } catch {
      toast.error('Failed to delete snippet.');
    }
  };

  const handleCopyCode = (id, code) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success('Code copied to clipboard!');
    setTimeout(() => setCopiedId(null), 1500);
  };

  // Revisions
  const handleRecordRevision = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/data-structures/topics/${detailData.topic._id}/revise`, revForm);
      toast.success('Topic marked as revised!');
      setRevForm({ revisionNotes: '', nextRevisionDate: '', learningStatus: 'Completed' });
      openTopicDetail(detailData.topic._id);
      fetchAll();
    } catch {
      toast.error('Failed to record revision.');
    }
  };

  const stats = statsData?.stats || {
    totalTopics: 0,
    completedCount: 0,
    learningCount: 0,
    revisionCount: 0,
    overallProgress: 0,
  };
  const categoryProgress = statsData?.categoryProgress || [];
  const overdueRevisions = statsData?.overdueRevisions || [];
  const upcomingRevisions = statsData?.upcomingRevisions || [];

  // TOPIC NOTEBOOK DETAIL VIEW
  if (detailData?.topic) {
    const t = detailData.topic;
    const snippets = detailData.snippets || [];
    const revisions = detailData.revisions || [];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => {
              setDetailData(null);
              fetchAll();
            }}
            className="mylog-btn-secondary flex items-center gap-2 text-xs"
          >
            <ArrowLeft className="w-4 h-4" /> Back to My Data Structures
          </button>
          <div className="flex gap-2">
            <button onClick={() => openEditTopic(t)} className="mylog-btn-secondary flex items-center gap-1.5 text-xs">
              <Edit2 className="w-3.5 h-3.5" /> Edit Topic
            </button>
            <button
              onClick={() => handleDeleteTopic(t._id)}
              className="px-3 py-2 rounded-xl bg-[#FEF9C3] text-[#854D0E] border border-[#FDE047] text-xs font-bold cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>

        {/* Topic Header Card */}
        <div className="mylog-card mylog-card-sky p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-3 py-0.5 rounded-full bg-white border border-[#7DD3FC] text-[#0284C7] text-xs font-bold">
                  {t.categoryName}
                </span>
                <span className={`px-3 py-0.5 rounded-full text-xs font-bold border ${getDsStatusBadge(t.learningStatus)}`}>
                  {t.learningStatus}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold font-display text-slate-800">{t.topicName}</h1>
              {t.definition && <p className="text-sm text-slate-600 mt-1">{t.definition}</p>}
            </div>

            <div className="text-right text-xs text-slate-600 space-y-1">
              <div>Last Studied: <strong>{formatDate(t.lastStudiedDate)}</strong></div>
              <div>Next Revision: <strong>{t.nextRevisionDate ? formatDate(t.nextRevisionDate) : 'Not scheduled'}</strong></div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Topic Mastery Progress</span>
              <span>{t.completionPercentage}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white border border-[#BAE6FD] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#7DD3FC] to-[#C084FC] rounded-full transition-all"
                style={{ width: `${t.completionPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Notebook Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Concept & Overview', icon: BookOpen },
            { id: 'code', label: `Code Notebook (${snippets.length})`, icon: Code2 },
            { id: 'notes', label: 'Visual Study Notes', icon: FileText },
            { id: 'revisions', label: `Revisions (${revisions.length})`, icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setNotebookTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
                  notebookTab === tab.id
                    ? 'bg-gradient-to-r from-[#BAE6FD] via-[#E9D5FF] to-[#FEF08A] text-slate-800 border border-[#7DD3FC] shadow-sm'
                    : 'bg-white/90 text-slate-600 border border-[#BAE6FD]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB A: CONCEPT & OVERVIEW */}
        {notebookTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { title: 'Detailed Explanation', value: t.detailedExplanation, card: 'bg-white border-[#BAE6FD]' },
              { title: 'Important Points', value: t.importantPoints, card: 'mylog-card-yellow' },
              { title: 'Algorithms', value: t.algorithms, card: 'mylog-card-lavender' },
              { title: 'Real-World Examples', value: t.realWorldExamples, card: 'mylog-card-sky' },
              { title: 'Advantages', value: t.advantages, card: 'bg-white border-[#BAE6FD]' },
              { title: 'Disadvantages', value: t.disadvantages, card: 'mylog-card-lavender' },
              { title: 'Applications', value: t.applications, card: 'mylog-card-sky' },
              { title: 'Quick Personal Notes', value: t.personalNotes, card: 'mylog-card-yellow' },
            ].map((sec) => (
              <div key={sec.title} className={`mylog-card p-5 space-y-2 ${sec.card}`}>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  {sec.title}
                </h3>
                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {sec.value || 'Not added yet. Click Edit Topic to fill this section.'}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* TAB B: CODE NOTEBOOK */}
        {notebookTab === 'code' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold font-display text-slate-800">Code Snippets</h2>
              <button onClick={openAddSnippet} className="mylog-btn-primary flex items-center gap-1.5 text-xs">
                <Plus className="w-4 h-4" /> Add Code Snippet
              </button>
            </div>

            {snippets.length === 0 ? (
              <EmptyState
                icon={Code2}
                title="No code snippets saved yet"
                description="Store Python, Java, C, C++, or JavaScript implementations with complexity analysis."
                actionLabel="Add Code Snippet"
                onAction={openAddSnippet}
              />
            ) : (
              <div className="space-y-4">
                {snippets.map((s) => (
                  <div key={s._id} className="mylog-card overflow-hidden border-[#BAE6FD]">
                    <div className="px-5 py-3.5 border-b border-[#BAE6FD]/60 bg-gradient-to-r from-[#F0F9FF] via-[#FAF5FF] to-[#FEFCE8] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#D8B4FE] text-[#7E22CE] text-xs font-bold">
                          {s.language}
                        </span>
                        <h3 className="font-bold text-slate-800">{s.codeTitle}</h3>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {s.timeComplexity && (
                          <span className="px-2 py-0.5 rounded bg-white border border-[#BAE6FD] text-[11px] font-semibold text-slate-700">
                            Time: {s.timeComplexity}
                          </span>
                        )}
                        {s.spaceComplexity && (
                          <span className="px-2 py-0.5 rounded bg-[#FEF9C3] border border-[#FDE047] text-[11px] font-semibold text-[#854D0E]">
                            Space: {s.spaceComplexity}
                          </span>
                        )}
                        <button
                          onClick={() => handleCopyCode(s._id, s.codeSnippet)}
                          className="p-1.5 rounded-lg bg-white border border-[#BAE6FD] text-[#0284C7] hover:bg-[#E0F2FE] cursor-pointer"
                          title="Copy Code"
                        >
                          {copiedId === s._id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => openEditSnippet(s)}
                          className="p-1.5 rounded-lg bg-white border border-[#E9D5FF] text-[#7E22CE] cursor-pointer"
                          title="Edit Snippet"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSnippet(s._id)}
                          className="p-1.5 rounded-lg bg-white border border-[#FDE047] text-[#854D0E] cursor-pointer"
                          title="Delete Snippet"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Syntax-Highlighted Code Block */}
                    <div className="p-4 bg-[#F8FBFF] overflow-x-auto font-mono text-xs leading-relaxed text-slate-800 border-b border-[#BAE6FD]/50">
                      {s.codeSnippet.split('\n').map((line, idx) => (
                        <div key={idx} className="flex gap-4">
                          <span className="select-none text-slate-400 w-6 text-right shrink-0">{idx + 1}</span>
                          <span className="whitespace-pre">{highlightLine(line)}</span>
                        </div>
                      ))}
                    </div>

                    {(s.codeExplanation || s.sampleInput || s.expectedOutput) && (
                      <div className="p-4 bg-white space-y-2 text-xs text-slate-700">
                        {s.codeExplanation && (
                          <div>
                            <strong className="text-slate-800">Explanation:</strong> {s.codeExplanation}
                          </div>
                        )}
                        {(s.sampleInput || s.expectedOutput) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            {s.sampleInput && (
                              <div className="p-2.5 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD]">
                                <div className="font-bold text-slate-600 mb-0.5">Sample Input</div>
                                <pre className="font-mono whitespace-pre-wrap">{s.sampleInput}</pre>
                              </div>
                            )}
                            {s.expectedOutput && (
                              <div className="p-2.5 rounded-xl bg-[#FAF5FF] border border-[#E9D5FF]">
                                <div className="font-bold text-slate-600 mb-0.5">Expected Output</div>
                                <pre className="font-mono whitespace-pre-wrap">{s.expectedOutput}</pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB C: VISUAL STUDY NOTES (AUTO-SAVE) */}
        {notebookTab === 'notes' && (
          <div className="mylog-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold font-display text-slate-800">Visual Learning Notes</h2>
                <p className="text-xs text-slate-500">Auto-saves safely to MongoDB as you type.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#FEF9C3] border border-[#FDE047] text-[11px] font-bold text-[#854D0E]">
                  {noteSaveState}
                </span>
                <button onClick={handleManualNoteSave} className="mylog-btn-primary flex items-center gap-1.5 text-xs py-1.5">
                  <Save className="w-3.5 h-3.5" /> Save Now
                </button>
              </div>
            </div>

            {/* Formatting Helpers */}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => insertNoteTemplate('\n## Heading\n')} className="mylog-btn-secondary text-xs py-1 px-3">
                + Heading
              </button>
              <button type="button" onClick={() => insertNoteTemplate('\n• Key Point: ')} className="mylog-btn-secondary text-xs py-1 px-3">
                + Bullet Point
              </button>
              <button type="button" onClick={() => insertNoteTemplate('\n★ IMPORTANT CONCEPT: ')} className="mylog-btn-secondary text-xs py-1 px-3">
                + Highlight
              </button>
              <button type="button" onClick={() => insertNoteTemplate('\nExample:\nInput -> Output\n')} className="mylog-btn-secondary text-xs py-1 px-3">
                + Example
              </button>
            </div>

            <textarea
              rows={12}
              value={noteForm.content}
              onChange={(e) => triggerNoteAutoSave({ ...noteForm, content: e.target.value })}
              placeholder="Write detailed study notes, step-by-step dry runs, edge cases, and examples..."
              className="mylog-input font-sans leading-relaxed"
            />

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Reference URLs (comma separated)
              </label>
              <input
                type="text"
                value={noteForm.referenceUrls}
                onChange={(e) => triggerNoteAutoSave({ ...noteForm, referenceUrls: e.target.value })}
                placeholder="https://visualgo.net/en, https://cp-algorithms.com/..."
                className="mylog-input"
              />
              {noteForm.referenceUrls && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {noteForm.referenceUrls
                    .split(',')
                    .map((u) => u.trim())
                    .filter(Boolean)
                    .map((u, i) => (
                      <a
                        key={i}
                        href={u.startsWith('http') ? u : `https://${u}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-[#0284C7] hover:underline flex items-center gap-1"
                      >
                        {u} <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB D: REVISIONS */}
        {notebookTab === 'revisions' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleRecordRevision} className="mylog-card mylog-card-yellow p-6 space-y-4">
              <h2 className="text-base font-extrabold font-display text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#A16207]" /> Mark as Revised
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Revision Notes</label>
                <textarea
                  rows={3}
                  value={revForm.revisionNotes}
                  onChange={(e) => setRevForm({ ...revForm, revisionNotes: e.target.value })}
                  placeholder="What did you revise? Any weak spots?"
                  className="mylog-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Next Revision Date</label>
                  <input
                    type="date"
                    value={revForm.nextRevisionDate}
                    onChange={(e) => setRevForm({ ...revForm, nextRevisionDate: e.target.value })}
                    className="mylog-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Updated Status</label>
                  <select
                    value={revForm.learningStatus}
                    onChange={(e) => setRevForm({ ...revForm, learningStatus: e.target.value })}
                    className="mylog-input"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" className="mylog-btn-primary w-full text-xs">
                Record Revision
              </button>
            </form>

            <div className="mylog-card mylog-card-lavender p-6 space-y-4">
              <h2 className="text-base font-extrabold font-display text-slate-800">Revision History</h2>
              {revisions.length === 0 ? (
                <p className="text-sm text-slate-600 py-6 text-center">No revisions recorded yet.</p>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto">
                  {revisions.map((r) => (
                    <div key={r._id} className="p-3.5 rounded-xl bg-white/95 border border-[#D8B4FE] text-xs space-y-1">
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>Revised on {formatDateTime(r.revisedAt)}</span>
                        {r.nextRevisionDate && (
                          <span className="text-[#0284C7]">Next: {formatDate(r.nextRevisionDate)}</span>
                        )}
                      </div>
                      {r.revisionNotes && <p className="text-slate-600">{r.revisionNotes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Code Snippet Modal */}
        <Modal
          isOpen={snippetModalOpen}
          onClose={() => setSnippetModalOpen(false)}
          title={editingSnippet ? 'Edit Code Snippet' : 'Add Code Snippet'}
          maxWidth="max-w-3xl"
        >
          <form onSubmit={handleSaveSnippet} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Code Title *</label>
                <input
                  type="text"
                  value={snippetForm.codeTitle}
                  onChange={(e) => setSnippetForm({ ...snippetForm, codeTitle: e.target.value })}
                  placeholder="e.g., Kadane's Algorithm Implementation"
                  className="mylog-input"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Language</label>
                <select
                  value={snippetForm.language}
                  onChange={(e) => setSnippetForm({ ...snippetForm, language: e.target.value })}
                  className="mylog-input"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Code Snippet *</label>
              <textarea
                rows={8}
                value={snippetForm.codeSnippet}
                onChange={(e) => setSnippetForm({ ...snippetForm, codeSnippet: e.target.value })}
                placeholder="Paste or write your code here..."
                className="mylog-input font-mono text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Code Explanation</label>
              <textarea
                rows={2}
                value={snippetForm.codeExplanation}
                onChange={(e) => setSnippetForm({ ...snippetForm, codeExplanation: e.target.value })}
                className="mylog-input"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Sample Input</label>
                <input type="text" value={snippetForm.sampleInput} onChange={(e) => setSnippetForm({ ...snippetForm, sampleInput: e.target.value })} className="mylog-input font-mono text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Expected Output</label>
                <input type="text" value={snippetForm.expectedOutput} onChange={(e) => setSnippetForm({ ...snippetForm, expectedOutput: e.target.value })} className="mylog-input font-mono text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Time Complexity</label>
                <input type="text" value={snippetForm.timeComplexity} onChange={(e) => setSnippetForm({ ...snippetForm, timeComplexity: e.target.value })} placeholder="O(n)" className="mylog-input" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Space Complexity</label>
                <input type="text" value={snippetForm.spaceComplexity} onChange={(e) => setSnippetForm({ ...snippetForm, spaceComplexity: e.target.value })} placeholder="O(1)" className="mylog-input" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSnippetModalOpen(false)} className="mylog-btn-secondary">Cancel</button>
              <button type="submit" className="mylog-btn-primary">Save Snippet</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // MAIN DATA STRUCTURES DASHBOARD VIEW
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mylog-card mylog-card-sky p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-[#BAE6FD] text-[11px] font-bold text-[#0284C7] mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            <span>LEARNING NOTEBOOK</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-800">
            My Data Structures
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Learn, organize, practice and master your data structures concepts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={() => setCatModalOpen(true)} className="mylog-btn-secondary flex items-center gap-1.5 text-xs">
            <Plus className="w-4 h-4 text-[#7E22CE]" /> Add Category
          </button>
          <button onClick={openCreateTopic} className="mylog-btn-primary flex items-center gap-1.5 text-xs">
            <Plus className="w-4 h-4" /> Add Topic
          </button>
        </div>
      </div>

      {/* 4 Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="mylog-card mylog-card-interactive mylog-card-sky p-5">
          <div className="text-xs font-semibold text-slate-600 mb-2">Total Topics</div>
          <div className="text-3xl font-extrabold font-display text-[#0284C7]">{stats.totalTopics}</div>
        </div>
        <div className="mylog-card mylog-card-interactive bg-white border-[#BAE6FD] p-5">
          <div className="text-xs font-semibold text-slate-600 mb-2">Topics Completed</div>
          <div className="text-3xl font-extrabold font-display text-[#0369A1]">{stats.completedCount}</div>
        </div>
        <div className="mylog-card mylog-card-interactive mylog-card-lavender p-5">
          <div className="text-xs font-semibold text-slate-600 mb-2">Currently Learning</div>
          <div className="text-3xl font-extrabold font-display text-[#7E22CE]">{stats.learningCount}</div>
        </div>
        <div className="mylog-card mylog-card-interactive mylog-card-yellow p-5">
          <div className="text-xs font-semibold text-slate-600 mb-2">Need Revision</div>
          <div className="text-3xl font-extrabold font-display text-[#A16207]">{stats.revisionCount}</div>
        </div>
      </div>

      {/* Learning Progress Chart & Revision Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 mylog-card mylog-card-lavender p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold font-display text-slate-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7E22CE]" /> Learning Progress by Category
            </h2>
            <span className="px-3 py-1 rounded-full bg-white border border-[#D8B4FE] text-xs font-extrabold text-[#7E22CE]">
              {stats.overallProgress}% Overall
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1">
            {categoryProgress.map((c) => (
              <div key={c.categoryId} className="p-3 rounded-xl bg-white/90 border border-[#D8B4FE]/70 space-y-1.5">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span className="truncate">{c.name}</span>
                  <span className="text-[#0284C7] shrink-0">
                    {c.completed}/{c.total} ({c.progress}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F0F9FF] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#7DD3FC] to-[#C084FC] rounded-full transition-all"
                    style={{ width: `${c.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mylog-card mylog-card-yellow p-6 space-y-3">
          <h2 className="text-base font-extrabold font-display text-slate-800 flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#A16207]" /> Revision Reminders
          </h2>
          {overdueRevisions.length === 0 && upcomingRevisions.length === 0 ? (
            <p className="text-xs text-slate-600 py-8 text-center">
              No scheduled revisions yet. Set a next revision date inside any topic!
            </p>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {overdueRevisions.map((t) => (
                <div
                  key={t._id}
                  onClick={() => openTopicDetail(t._id)}
                  className="p-2.5 rounded-xl bg-[#FEF08A]/70 border border-[#FDE047] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#854D0E] truncate">Overdue: {t.topicName}</div>
                    <div className="text-[11px] text-slate-600">{t.categoryName}</div>
                  </div>
                  <span className="text-[11px] font-bold text-[#854D0E] shrink-0">
                    {formatDate(t.nextRevisionDate)}
                  </span>
                </div>
              ))}
              {upcomingRevisions.map((t) => (
                <div
                  key={t._id}
                  onClick={() => openTopicDetail(t._id)}
                  className="p-2.5 rounded-xl bg-white/90 border border-[#BAE6FD] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 truncate">{t.topicName}</div>
                    <div className="text-[11px] text-slate-500">{t.categoryName}</div>
                  </div>
                  <span className="text-[11px] font-bold text-[#0284C7] shrink-0">
                    {formatDate(t.nextRevisionDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCategory('All')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
            selectedCategory === 'All'
              ? 'bg-gradient-to-r from-[#BAE6FD] via-[#E9D5FF] to-[#FEF08A] text-slate-800 border border-[#7DD3FC]'
              : 'bg-white/90 text-slate-600 border border-[#BAE6FD]'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            onClick={() => setSelectedCategory(cat._id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
              selectedCategory === cat._id
                ? 'bg-gradient-to-r from-[#BAE6FD] via-[#E9D5FF] to-[#FEF08A] text-slate-800 border border-[#7DD3FC]'
                : 'bg-white/90 text-slate-600 border border-[#BAE6FD]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="mylog-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics, keywords, notes..."
            className="mylog-input pl-9"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="mylog-input">
          <option value="All">All Learning Statuses</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <input
          type="date"
          value={studyDateFilter}
          onChange={(e) => setStudyDateFilter(e.target.value)}
          className="mylog-input"
          title="Filter by study date"
        />
      </div>

      {/* Topics Grid */}
      {loading ? (
        <LoadingSpinner variant="cards" />
      ) : topics.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No Data Structure topics yet"
          description="Start building your personal Data Structures notebook with explanations, code snippets, study notes, and revision tracking."
          actionLabel="Add First Topic"
          onAction={openCreateTopic}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {topics.map((t, idx) => (
            <div
              key={t._id}
              onClick={() => openTopicDetail(t._id)}
              className={`mylog-card mylog-card-interactive p-5 cursor-pointer flex flex-col justify-between gap-4 ${
                idx % 3 === 0 ? 'mylog-card-sky' : idx % 3 === 1 ? 'mylog-card-lavender' : 'mylog-card-yellow'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-white border border-[#BAE6FD] text-[11px] font-bold text-[#0284C7]">
                    {t.categoryName}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getDsStatusBadge(t.learningStatus)}`}>
                    {t.learningStatus}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-800 truncate">{t.topicName}</h3>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                  {t.definition || t.detailedExplanation || 'Click to open notebook, code snippets, and notes.'}
                </p>
              </div>

              <div className="space-y-2.5 pt-3 border-t border-sky-200/70">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                    <span>Completion</span>
                    <span>{t.completionPercentage}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white border border-[#BAE6FD] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#7DD3FC] to-[#C084FC]"
                      style={{ width: `${t.completionPercentage}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>Studied: {formatDate(t.lastStudiedDate)}</span>
                  <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => openEditTopic(t)} className="p-1.5 rounded-lg hover:bg-white text-[#7E22CE] cursor-pointer">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDeleteTopic(t._id)} className="p-1.5 rounded-lg hover:bg-white text-[#854D0E] cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Topic Modal */}
      <Modal
        isOpen={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title={editingTopic ? 'Edit Topic' : 'Add Data Structure Topic'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveTopic} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Topic Name *</label>
              <input
                type="text"
                value={topicForm.topicName}
                onChange={(e) => setTopicForm({ ...topicForm, topicName: e.target.value })}
                placeholder="e.g., Binary Search, AVL Tree, Dijkstra's Algorithm"
                className="mylog-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Category *</label>
              <select
                value={topicForm.categoryId}
                onChange={(e) => setTopicForm({ ...topicForm, categoryId: e.target.value })}
                className="mylog-input"
                required
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Learning Status</label>
              <select
                value={topicForm.learningStatus}
                onChange={(e) => setTopicForm({ ...topicForm, learningStatus: e.target.value })}
                className="mylog-input"
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Completion ({topicForm.completionPercentage}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={topicForm.completionPercentage}
                onChange={(e) => setTopicForm({ ...topicForm, completionPercentage: Number(e.target.value) })}
                className="w-full accent-[#7E22CE]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date Studied</label>
              <input
                type="date"
                value={topicForm.dateStudied}
                onChange={(e) => setTopicForm({ ...topicForm, dateStudied: e.target.value })}
                className="mylog-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Next Revision Date</label>
              <input
                type="date"
                value={topicForm.nextRevisionDate}
                onChange={(e) => setTopicForm({ ...topicForm, nextRevisionDate: e.target.value })}
                className="mylog-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Definition</label>
            <textarea rows={2} value={topicForm.definition} onChange={(e) => setTopicForm({ ...topicForm, definition: e.target.value })} className="mylog-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Detailed Explanation</label>
            <textarea rows={3} value={topicForm.detailedExplanation} onChange={(e) => setTopicForm({ ...topicForm, detailedExplanation: e.target.value })} className="mylog-input" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Important Points</label>
              <textarea rows={2} value={topicForm.importantPoints} onChange={(e) => setTopicForm({ ...topicForm, importantPoints: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Real-World Examples</label>
              <textarea rows={2} value={topicForm.realWorldExamples} onChange={(e) => setTopicForm({ ...topicForm, realWorldExamples: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Algorithms</label>
              <textarea rows={2} value={topicForm.algorithms} onChange={(e) => setTopicForm({ ...topicForm, algorithms: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Applications</label>
              <textarea rows={2} value={topicForm.applications} onChange={(e) => setTopicForm({ ...topicForm, applications: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Advantages</label>
              <textarea rows={2} value={topicForm.advantages} onChange={(e) => setTopicForm({ ...topicForm, advantages: e.target.value })} className="mylog-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Disadvantages</label>
              <textarea rows={2} value={topicForm.disadvantages} onChange={(e) => setTopicForm({ ...topicForm, disadvantages: e.target.value })} className="mylog-input" />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTopicModalOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" disabled={savingTopic} className="mylog-btn-primary">
              {savingTopic ? 'Saving...' : editingTopic ? 'Update Topic' : 'Save Topic'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Custom Category Modal */}
      <Modal isOpen={catModalOpen} onClose={() => setCatModalOpen(false)} title="Add Custom Category">
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Category Name *</label>
            <input
              type="text"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              placeholder="e.g., Tries, Segment Trees, Disjoint Set"
              className="mylog-input"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
            <input
              type="text"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="mylog-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCatModalOpen(false)} className="mylog-btn-secondary">Cancel</button>
            <button type="submit" className="mylog-btn-primary">Add Category</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DataStructures;
