// ============================================================
// OMS — Orphan Management System Backend
// Express + MongoDB Atlas
// ============================================================
require('dotenv').config();
const express     = require('express');
const mongoose    = require('mongoose');
const cors        = require('cors');
const path        = require('path');
const compression = require('compression');
const rateLimit   = require('express-rate-limit');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ───────────────────────────────────────────────
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const limiter = rateLimit({ windowMs: 60_000, max: 300, standardHeaders: true, legacyHeaders: false });
app.use('/api/', limiter);

// ── MongoDB Schema ───────────────────────────────────────────
// One document per "organization" — stores the entire app state
// (orphans, users, schools, scores, subjects, graduates, books, etc.)
const orgSchema = new mongoose.Schema({
  orgId:     { type: String, required: true, unique: true, index: true },
  password:  { type: String, required: true },
  data:      { type: mongoose.Schema.Types.Mixed, default: {} },
  updatedAt: { type: Date, default: Date.now }
});

const Org = mongoose.model('Org', orgSchema);

// ── DB Connect ───────────────────────────────────────────────
let dbReady = false;

mongoose.connect(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 8000,
  socketTimeoutMS: 45000
}).then(() => {
  dbReady = true;
  console.log('✅ MongoDB connected');
}).catch(err => {
  console.error('❌ MongoDB connection error:', err.message);
});

function requireDb(req, res, next) {
  if (!dbReady) return res.status(503).json({ error: 'Database not ready — please wait a moment' });
  next();
}

// ── Default Data ─────────────────────────────────────────────
function buildDefaultData(orgId) {
  return {
    orphans: [],
    users: [
      { id: 'u1', username: 'admin',  password: 'admin123',  fullName: 'System Administrator', role: 'admin'  },
      { id: 'u2', username: 'editor', password: 'edit123',   fullName: 'Data Editor',           role: 'editor' },
      { id: 'u3', username: 'viewer', password: 'view123',   fullName: 'Read-Only Viewer',      role: 'viewer' },
    ],
    schools: [
      { id: 'sc1', name: 'مکتب نور' },
      { id: 'sc2', name: 'مکتب امید' },
      { id: 'sc3', name: 'مکتب آینده' },
    ],
    subjects: ['قرآن','دری','پشتو','ریاضی','انگلیسی','علوم','تاریخ','جغرافیه','اسلامیات','رسم']
      .map(n => ({ name: n, teacher: '', time: '' })),
    scores:     [],
    graduates:  [],
    books:      [],
    bookTx:     [],
    seasonDays: {},
    settings:   { orgName: orgId + ' — Orphan Management' }
  };
}

// ── API Routes ───────────────────────────────────────────────

// Health
app.get('/api/health', (req, res) => {
  res.json({ ok: true, db: dbReady, ts: Date.now() });
});

// LOGIN — loads full org data; creates org on first login
app.post('/api/login', requireDb, async (req, res) => {
  try {
    const { orgId, username, password } = req.body;
    if (!orgId || !username || !password)
      return res.status(400).json({ error: 'orgId, username and password required' });

    const cleanOrg = orgId.toLowerCase().trim().replace(/[^a-z0-9\-_]/g, '');
    let org = await Org.findOne({ orgId: cleanOrg });

    if (!org) {
      // First time — create with defaults, use this password as org master
      const defaultData = buildDefaultData(cleanOrg);
      org = await Org.create({ orgId: cleanOrg, password, data: defaultData });
      // Verify staff credentials against default users
      const user = defaultData.users.find(u => u.username === username && u.password === password);
      if (!user) return res.status(401).json({ error: 'Invalid username or password' });
      return res.json({ ok: true, created: true, data: defaultData, user });
    }

    // Verify org master password (the password set at first login)
    if (org.password !== password) {
      // Maybe it's a staff password — check inside org.data.users
      const user = (org.data.users || []).find(u => u.username === username && u.password === password);
      if (!user) return res.status(401).json({ error: 'Invalid username or password' });
      return res.json({ ok: true, data: org.data, user });
    }

    // Master password matches — find user in stored users
    const user = (org.data.users || []).find(u => u.username === username);
    if (!user) return res.status(401).json({ error: 'User not found in organization' });
    return res.json({ ok: true, data: org.data, user });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// SAVE — full state replace
app.post('/api/save', requireDb, async (req, res) => {
  try {
    const { orgId, password, data } = req.body;
    if (!orgId || !password || !data)
      return res.status(400).json({ error: 'orgId, password and data required' });

    const cleanOrg = orgId.toLowerCase().trim();
    const org = await Org.findOne({ orgId: cleanOrg });
    if (!org) return res.status(404).json({ error: 'Organization not found — login first' });

    // Accept either master password or any admin user password
    const isAdmin = (org.data.users || []).some(u => u.password === password && u.role === 'admin');
    if (org.password !== password && !isAdmin)
      return res.status(401).json({ error: 'Invalid credentials' });

    await Org.updateOne(
      { orgId: cleanOrg },
      { $set: { data, updatedAt: new Date() } }
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('Save error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// LOAD — reload fresh data
app.post('/api/load', requireDb, async (req, res) => {
  try {
    const { orgId, password } = req.body;
    const cleanOrg = orgId?.toLowerCase().trim();
    const org = await Org.findOne({ orgId: cleanOrg });
    if (!org) return res.status(404).json({ error: 'Not found' });
    const isAdmin = (org.data.users || []).some(u => u.password === password && u.role === 'admin');
    if (org.password !== password && !isAdmin)
      return res.status(401).json({ error: 'Invalid credentials' });
    res.json({ ok: true, data: org.data });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// CHANGE org master PASSWORD
app.post('/api/change-password', requireDb, async (req, res) => {
  try {
    const { orgId, oldPassword, newPassword } = req.body;
    const cleanOrg = orgId?.toLowerCase().trim();
    const org = await Org.findOne({ orgId: cleanOrg });
    if (!org || org.password !== oldPassword)
      return res.status(401).json({ error: 'Invalid credentials' });
    await Org.updateOne({ orgId: cleanOrg }, { $set: { password: newPassword } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ── Serve Frontend ───────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🏠 OMS server running on port ${PORT}`);
});
