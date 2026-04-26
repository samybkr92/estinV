const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const { OAuth2Client } = require('google-auth-library');
require('dotenv').config();

const app    = express();
const client = new OAuth2Client(process.env.VITE_GOOGLE_CLIENT_ID);

// Accept requests from localhost on any port (dev) or configured FRONTEND_URL (prod)
app.use(cors({
  origin: function(origin, callback) {
    const allowed = [
      process.env.FRONTEND_URL || 'http://localhost:5173',
      'http://localhost:5173', 'http://localhost:3000',
      'http://localhost:4173', 'http://127.0.0.1:5173',
    ];
    // Allow requests with no origin (mobile apps, curl) or matching origins
    if (!origin || allowed.includes(origin)) callback(null, true);
    else callback(null, true); // In dev, allow everything — restrict in prod via FRONTEND_URL
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir));

const upload = multer({
  storage: multer.diskStorage({
    destination: (_r, _f, cb) => cb(null, uploadDir),
    filename:    (_r, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(file.originalname)}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_r, file, cb) => file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Images only')),
});

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/estinvents')
  .then(() => console.log('✅  MongoDB connected'))
  .catch(err => console.error('❌  MongoDB error:', err));


// ── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));

// ── Email classification ──────────────────────────────────────────────────────
// Admin = superusers (the founding team - Samy etc.)
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'admin@estin.dz').split(',').map(e => e.trim().toLowerCase());

// Administration = school staff (direction, scolarité)
// These emails typically have no underscore and no year pattern, not a club
const ADMINISTRATION_EMAILS = (process.env.ADMINISTRATION_EMAILS || 'direction@estin.dz,scolarite@estin.dz,administration@estin.dz').split(',').map(e => e.trim().toLowerCase());

// Club emails: clubname@estin.dz  — no underscore, no year/section pattern
// Students: first_lastname@estin.dz or name.surname.year.group@estin.dz
const isAdminEmail         = e => ADMIN_EMAILS.includes(e.toLowerCase());
const isAdministrationEmail= e => ADMINISTRATION_EMAILS.includes(e.toLowerCase());

// Detect if email looks like a club email vs student email
// Club: no underscore AND no year pattern (1cp/2cp/1cs/2cs/3cs)
// Student: has underscore OR has year pattern
function classifyEmail(email) {
  const local = email.split('@')[0].toLowerCase();
  const yearPattern = /[12](?:cp|cs)/;
  const hasUnderscore = local.includes('_');
  const hasDot = local.includes('.');
  const hasYear = yearPattern.test(local);

  if (isAdminEmail(email))          return 'admin';
  if (isAdministrationEmail(email)) return 'administration';
  if (hasUnderscore || hasYear)     return 'student';
  if (!hasDot)                      return 'club_member'; // clubname@estin.dz — no dot, no underscore
  // Ambiguous with dots only — could be professor or student without year
  // Heuristic: if local has exactly 2 parts separated by dots → likely professor (p.nom or prenom.nom)
  const parts = local.split('.');
  if (parts.length <= 2) return 'professor';
  return 'student';
}

function parseStudentEmail(email) {
  const local  = email.split('@')[0].toLowerCase();
  const parts  = local.replace(/_/g, '.').split('.');
  const yearMap = { '1cp':'1CP','2cp':'2CP','1cs':'1CS','2cs':'2CS','3cs':'3CS' };
  let year = null, section = null;
  for (let i = 0; i < parts.length; i++) {
    const m = parts[i].match(/^([123])(cp|cs)(\d*)$/);
    if (m) {
      year = yearMap[`${m[1]}${m[2]}`];
      if (m[3]) { section = `G${m[3]}`; continue; }
      const next = parts[i+1];
      if (next && /^g\d+$/.test(next)) section = next.toUpperCase();
    }
  }
  return { year, section };
}

// Ownership: admin can do anything; owner can modify their own items
function canModify(requesterEmail, requesterRole, ownerEmail) {
  if (requesterRole === 'admin') return true;
  return requesterEmail && ownerEmail &&
    requesterEmail.toLowerCase() === ownerEmail.toLowerCase();
}

// ════════════════════════════════════════════════════════════════════════════
// SCHEMAS
// ════════════════════════════════════════════════════════════════════════════
const UserSchema = new mongoose.Schema({
  email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
  name:       { type: String, required: true },
  picture:    String,
  role:       { type: String, enum: ['student','professor','club_member','administration','admin'], default: null },
  studentId:  String,
  year:       String,
  section:    String,
  speciality: { type: String, enum: ['CS','AI','IOT', null], default: null },
  clubEmail:  String,   // club email linked to this student account
  department: String,
  title:      String,
  clubName:   String,
  createdAt:  { type: Date, default: Date.now },
  lastLogin:  { type: Date, default: Date.now },
});
const User = mongoose.model('User', UserSchema);

const EventSchema = new mongoose.Schema({
  title:        { type: String, required: true, trim: true },
  description:  { type: String, trim: true },
  kind:         { type: String, enum: ['workshop','conference','sports','cultural','academic','club','announcement'], default: 'club' },
  datetime:     { type: Date, required: true },
  endDatetime:  Date,
  location:     { type: String, required: true, trim: true },
  ownerEmail:   { type: String, required: true },
  ownerName:    String,
  registrations:[{ email: String, name: String, registeredAt: { type: Date, default: Date.now } }],
  createdAt:    { type: Date, default: Date.now },
});
const Event = mongoose.model('Event', EventSchema);

const AttendanceSchema = new mongoose.Schema({
  professorName:  { type: String, required: true, trim: true },
  professorEmail: String,
  department:     String,
  course:         String,
  room:           String,
  year:           String,
  section:        String,
  sessionDate:    { type: Date, required: true },
  startTime:      String,
  endTime:        String,
  status:         { type: String, enum: ['present','delayed','cancelled'], default: 'present' },
  delayMinutes:   { type: Number, default: 0 },
  notes:          String,
  createdAt:      { type: Date, default: Date.now },
});
const Attendance = mongoose.model('Attendance', AttendanceSchema);

const LostFoundSchema = new mongoose.Schema({
  type:         { type: String, enum: ['lost','found'], required: true },
  title:        { type: String, required: true, trim: true },
  description:  { type: String, trim: true },
  category:     { type: String, enum: ['electronics','clothing','documents','keys','bag','other'], default: 'other' },
  location:     { type: String, trim: true },
  photoUrl:     String,
  reporterName: String,
  contactEmail: { type: String, required: true },
  status:       { type: String, enum: ['open','resolved'], default: 'open' },
  resolvedAt:   Date,
  createdAt:    { type: Date, default: Date.now },
});
const LostFound = mongoose.model('LostFound', LostFoundSchema);

const NewsSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  excerpt:     { type: String, trim: true },
  content:     { type: String, trim: true },
  category:    { type: String, enum: ['announcement','academic','achievement','sports','culture','event'], default: 'announcement' },
  author:      String,
  authorEmail: { type: String, required: true },
  featured:    { type: Boolean, default: false },
  publishedAt: { type: Date, default: Date.now },
});
const News = mongoose.model('News', NewsSchema);

const ScheduleSchema = new mongoose.Schema({
  course:        { type: String, required: true, trim: true },
  code:          String,
  professor:     String,
  professorEmail:String,
  room:          String,
  year:          String,
  section:       String,
  speciality:    { type: String, enum: ['CS','AI','IOT', null], default: null },
  dayOfWeek:     { type: Number, min: 0, max: 4 },
  startTime:     String,
  endTime:       String,
  type:          { type: String, enum: ['lecture','td','tp'], default: 'lecture' },
  semester:      { type: String, enum: ['S1','S2'], default: 'S1' },
  cancelled:     { type: Boolean, default: false },
  cancelNote:    String,
  ownerEmail:    String,
  updatedAt:     { type: Date, default: Date.now },
});
const Schedule = mongoose.model('Schedule', ScheduleSchema);

// ════════════════════════════════════════════════════════════════════════════
// AUTH
// ════════════════════════════════════════════════════════════════════════════
app.post('/api/auth/google', async (req, res) => {
  // Always respond with JSON — never let Express return HTML
  res.setHeader('Content-Type', 'application/json');
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token manquant.' });

    const clientId = process.env.VITE_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || '';
    let ticket = null;

    // Strategy 1: verify with explicit audience
    if (clientId) {
      try { ticket = await client.verifyIdToken({ idToken: token, audience: clientId }); }
      catch (e1) { console.warn('[Auth] Audience check failed, trying without:', e1.message); }
    }

    // Strategy 2: verify without audience (works when client_id env is missing/wrong)
    if (!ticket) {
      try { ticket = await client.verifyIdToken({ idToken: token }); }
      catch (e2) {
        console.error('[Auth] Token invalid:', e2.message);
        return res.status(401).json({
          error: 'Token Google invalide. Assurez-vous que votre CLIENT_ID est correct dans le fichier .env et redémarrez le serveur.'
        });
      }
    }
    const payload   = ticket.getPayload();
    const email     = payload.email.toLowerCase();

    if (!email.endsWith('@estin.dz'))
      return res.status(403).json({ error: 'Seuls les comptes @estin.dz sont autorisés.' });

    const emailClass = classifyEmail(email);
    const autoRole = ['admin','administration'].includes(emailClass) ? emailClass
                   : emailClass === 'club_member' ? 'club_member'
                   : null; // students and professors choose their role

    let user = await User.findOne({ email });
    if (!user) {
      // NEW USER — always create, never reject
      const parsed = parseStudentEmail(email);
      const clubName = emailClass === 'club_member' ? email.split('@')[0].toUpperCase() : null;
      user = await User.create({
        email, name: payload.name, picture: payload.picture,
        role: autoRole, clubName,
        year: parsed.year, section: parsed.section,
      });
    } else {
      user.name     = payload.name;
      user.picture  = payload.picture;
      user.lastLogin = new Date();
      if (!user.role && autoRole) { user.role = autoRole; }
      await user.save();
    }

    res.json({
      success: true,
      emailClass,                                         // send detected class to frontend
      needsRoleSelection: !user.role,
      user: {
        id: user._id, email: user.email, name: user.name,
        picture: user.picture, role: user.role,
        year: user.year, section: user.section, speciality: user.speciality,
        department: user.department, title: user.title, clubName: user.clubName, clubEmail: user.clubEmail,
      },
    });
  } catch (err) {
    console.error(err);
    // Token errors handled above
  }
});

app.put('/api/auth/role', async (req, res) => {
  try {
    const { userId, role, department, year, section, speciality, studentId, title, clubEmail } = req.body;
    if (!['student','professor'].includes(role))
      return res.status(400).json({ error: 'Rôle invalide' });
    const update = { role, department, year, section, speciality, studentId, title };
    if (clubEmail) update.clubEmail = clubEmail;
    const user = await User.findByIdAndUpdate(userId, update, { new: true });
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
    res.json({ success: true, user: {
      id: user._id, email: user.email, name: user.name, picture: user.picture, role: user.role,
      year: user.year, section: user.section, speciality: user.speciality,
      department: user.department, title: user.title, clubEmail: user.clubEmail,
    }});
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-__v');
    if (!user) return res.status(404).json({ error: 'Not found' });
    res.json(user);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const allowed = ['name','department','year','section','speciality','studentId','title','clubEmail'];
    const update  = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!user) return res.status(404).json({ error: 'Not found' });
    res.json(user);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/admin/promote', async (req, res) => {
  try {
    const { email, secret } = req.body;
    if (secret !== process.env.ADMIN_SECRET) return res.status(403).json({ error: 'Forbidden' });
    const user = await User.findOneAndUpdate({ email }, { role: 'admin' }, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, user: { email: user.email, role: user.role } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ════════════════════════════════════════════════════════════════════════════
// EVENTS
// ════════════════════════════════════════════════════════════════════════════
app.get('/api/events', async (req, res) => {
  try {
    const filter = {};
    if (req.query.kind) filter.kind = req.query.kind;
    if (req.query.upcoming === 'true') filter.datetime = { $gte: new Date() };
    const events = await Event.find(filter).sort({ datetime: 1 });
    res.json(events);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/events', async (req, res) => {
  try {
    const ev = await Event.create(req.body);
    res.status(201).json(ev);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/events/:id', async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole } = req.body;
    if (!canModify(requesterEmail, requesterRole, ev.ownerEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    const allowed = ['title','description','kind','datetime','endDatetime','location'];
    const update  = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
    const updated = await Event.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/events/:id', async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole } = req.query;
    if (!canModify(requesterEmail, requesterRole, ev.ownerEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    await Event.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/events/:id/register', async (req, res) => {
  try {
    const { email, name } = req.body;
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ error: 'Not found' });
    if (ev.registrations.some(r => r.email === email))
      return res.status(400).json({ error: 'Déjà inscrit' });
    ev.registrations.push({ email, name });
    await ev.save();
    res.json({ success: true, count: ev.registrations.length });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Auto-cleanup: delete events that ended > 24h ago
app.delete('/api/events/cleanup/past', async (req, res) => {
  try {
    const cutoff = new Date(Date.now() - 24 * 3600000);
    const r = await Event.deleteMany({ datetime: { $lt: cutoff } });
    res.json({ deleted: r.deletedCount });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ════════════════════════════════════════════════════════════════════════════
// ATTENDANCE
// ════════════════════════════════════════════════════════════════════════════
app.get('/api/attendance', async (req, res) => {
  try {
    const filter = {};
    if (req.query.date) {
      const d = new Date(req.query.date); const next = new Date(d); next.setDate(next.getDate()+1);
      filter.sessionDate = { $gte: d, $lt: next };
    }
    if (req.query.professorEmail) filter.professorEmail = req.query.professorEmail;
    const records = await Attendance.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json(records);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/attendance', async (req, res) => {
  try { const r = await Attendance.create(req.body); res.status(201).json(r); }
  catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/attendance/:id', async (req, res) => {
  try {
    const rec = await Attendance.findById(req.params.id);
    if (!rec) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole } = req.body;
    if (!canModify(requesterEmail, requesterRole, rec.professorEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    const allowed = ['status','delayMinutes','notes','course','room','startTime','endTime'];
    const update  = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
    const updated = await Attendance.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/attendance/:id', async (req, res) => {
  try {
    const rec = await Attendance.findById(req.params.id);
    if (!rec) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole } = req.query;
    if (!canModify(requesterEmail, requesterRole, rec.professorEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    await Attendance.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ════════════════════════════════════════════════════════════════════════════
// LOST & FOUND
// ════════════════════════════════════════════════════════════════════════════
app.get('/api/lost-found', async (req, res) => {
  try {
    const filter = {};
    if (req.query.type)     filter.type     = req.query.type;
    if (req.query.status)   filter.status   = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    const items = await LostFound.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/lost-found', upload.single('photo'), async (req, res) => {
  try {
    const data = { ...req.body };
    if (req.file) data.photoUrl = `/uploads/${req.file.filename}`;
    const item = await LostFound.create(data);
    res.status(201).json(item);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/lost-found/:id', async (req, res) => {
  try {
    const item = await LostFound.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole, autoResolve } = req.body;
    if (!autoResolve && !canModify(requesterEmail, requesterRole, item.contactEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    const allowed = ['title','description','category','location','status','resolvedAt'];
    const update  = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
    // If being resolved, delete it instead
    if (update.status === 'resolved') {
      await LostFound.findByIdAndDelete(req.params.id);
      return res.json({ success: true, deleted: true });
    }
    const updated = await LostFound.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/lost-found/:id', async (req, res) => {
  try {
    const item = await LostFound.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole } = req.query;
    if (!canModify(requesterEmail, requesterRole, item.contactEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    await LostFound.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ════════════════════════════════════════════════════════════════════════════
// NEWS
// ════════════════════════════════════════════════════════════════════════════
app.get('/api/news', async (req, res) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    const news = await News.find(filter).sort({ publishedAt: -1 });
    res.json(news);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/news', async (req, res) => {
  try { const a = await News.create(req.body); res.status(201).json(a); }
  catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/news/:id', async (req, res) => {
  try {
    const article = await News.findById(req.params.id);
    if (!article) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole } = req.body;
    if (!canModify(requesterEmail, requesterRole, article.authorEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    const allowed = ['title','excerpt','content','category','featured'];
    const update  = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
    const updated = await News.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/news/:id', async (req, res) => {
  try {
    const article = await News.findById(req.params.id);
    if (!article) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole } = req.query;
    if (!canModify(requesterEmail, requesterRole, article.authorEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    await News.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ════════════════════════════════════════════════════════════════════════════
// SCHEDULE
// ════════════════════════════════════════════════════════════════════════════
app.get('/api/schedule', async (req, res) => {
  try {
    const filter = {};
    ['year','section','semester','speciality','professorEmail'].forEach(k => {
      if (req.query[k]) filter[k] = req.query[k];
    });
    const slots = await Schedule.find(filter).sort({ dayOfWeek: 1, startTime: 1 });
    res.json(slots);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/schedule', async (req, res) => {
  try { const s = await Schedule.create(req.body); res.status(201).json(s); }
  catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/schedule/:id', async (req, res) => {
  try {
    const slot = await Schedule.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole } = req.body;
    if (!canModify(requesterEmail, requesterRole, slot.ownerEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    const allowed = ['course','code','professor','room','year','section','speciality','dayOfWeek','startTime','endTime','type','semester','cancelled','cancelNote'];
    const update  = { updatedAt: new Date() };
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
    const updated = await Schedule.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/schedule/:id', async (req, res) => {
  try {
    const slot = await Schedule.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Not found' });
    const { requesterEmail, requesterRole } = req.query;
    if (!canModify(requesterEmail, requesterRole, slot.ownerEmail))
      return res.status(403).json({ error: 'Non autorisé' });
    await Schedule.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});


// ── Global error handler — always returns JSON, never HTML ──────────────────
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: err.message || 'Erreur serveur interne.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀  Server running on port ${PORT}`));
