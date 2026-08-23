const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const { OAuth2Client } = require('google-auth-library');
if (fs.existsSync('./backend.env')) {
  require('dotenv').config({ path: './backend.env' });
} else {
  require('dotenv').config();
}
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

if (!process.env.CLOUDINARY_CLOUD_NAME) {
  console.error("❌ CLOUDINARY_CLOUD_NAME is missing! Images will be deleted on restart.");
} else {
  console.log("✅ Cloudinary configured for:", process.env.CLOUDINARY_CLOUD_NAME);
}

const app    = express();
// Use GOOGLE_CLIENT_ID first (backend var), fallback to VITE_GOOGLE_CLIENT_ID
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

// Accept requests from localhost on any port (dev) or configured FRONTEND_URL (prod)
app.use(cors({
  origin: function(origin, callback) {
    const allowed = [
      process.env.FRONTEND_URL || 'http://localhost:5173',
      'https://estinvents.vercel.app',
      'http://localhost:5173', 'http://localhost:3000',
      'http://localhost:4173', 'http://127.0.0.1:5173',
    ];
    // Vercel preview deployments get a generated subdomain per build.
    const isVercelPreview = origin && /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin);
    if (!origin || allowed.includes(origin) || isVercelPreview) return callback(null, true);
    console.warn(`[CORS_BLOCKED] ${origin}`);
    callback(new Error('Origin non autorisée.'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(readSession);   // fills req.auth from the Authorization header

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir));

// Serve frontend dist folder if it exists
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
}

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'lost-found',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'],
    transformation: [{ width: 1000, crop: 'limit', format: 'jpg' }],
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_r, file, cb) => file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Images only')),
});

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/estinvents')
  .then(() => {
    const conn = mongoose.connection;
    console.log(`✅ MongoDB connected to: ${conn.host}:${conn.port}/${conn.name}`);
    console.log(`📊 Current user count: ${conn.collection('users').countDocuments()}`);
  })
  .catch(err => console.error('❌ MongoDB error:', err));


// ── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));

// ── Email classification ──────────────────────────────────────────────────────
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'admin@estin.dz').split(',').map(e => e.trim().toLowerCase());
const ADMINISTRATION_EMAILS = (process.env.ADMINISTRATION_EMAILS || 'direction@estin.dz,scolarite@estin.dz,administration@estin.dz').split(',').map(e => e.trim().toLowerCase());

const isAdminEmail         = e => ADMIN_EMAILS.includes(e.toLowerCase());
const isAdministrationEmail= e => ADMINISTRATION_EMAILS.includes(e.toLowerCase());

function classifyEmail(email) {
  const local = email.split('@')[0].toLowerCase();
  const yearPattern = /[123](?:cp|cs)/;
  const hasUnderscore = local.includes('_');
  const hasDot = local.includes('.');
  const hasYear = yearPattern.test(local);

  if (isAdminEmail(email))          return 'admin';
  if (isAdministrationEmail(email)) return 'administration';
  if (hasUnderscore || hasYear)     return 'student';
  if (!hasDot)                      return 'club_member';
  const parts = local.split('.');
  if (parts.length <= 2) return 'professor';
  return 'student';
}

function logUserAction(action, user, extra = '') {
  const ts = new Date().toISOString();
  console.log(`[${ts}] 👤 ${action}: ${user.email} (${user.name}) | Role: ${user.role || 'pending'} ${extra}`);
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

/**
 * Can this account publish events / news?
 *
 * Roles club_member, professor, administration and admin always may. A student
 * who linked a club address in role selection posts on that club's behalf, so
 * a stored clubEmail grants the same rights. Mirrors the client-side rule in
 * src/context/AuthContext.jsx — the client gate is cosmetic, this one counts.
 */
async function canPublish(email) {
  if (!email) return false;
  const u = await User.findOne({ email: String(email).toLowerCase() });
  if (!u) return false;
  if (['club_member', 'professor', 'administration', 'admin'].includes(u.role)) return true;
  return Boolean(u.clubEmail);
}

/*
 * Identity comes from a signed token, never from the request body.
 * Previously canModify() read requesterRole straight off the query string, so
 * `?requesterRole=admin` let anyone edit or delete anything they liked.
 */
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.ADMIN_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: ADMIN_SECRET is not set — refusing to start without a signing key.');
  process.exit(1);
}
const signSession = (user) =>
  jwt.sign({ sub: String(user._id), email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '30d' });

/* Populates req.auth from the Authorization header, or leaves it null. */
function readSession(req, _res, next) {
  req.auth = null;
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (token) {
    try { req.auth = jwt.verify(token, JWT_SECRET); }
    catch { /* expired or tampered — stays anonymous */ }
  }
  next();
}

/* Rejects anonymous callers. */
function requireAuth(req, res, next) {
  if (!req.auth) return res.status(401).json({ error: 'Authentification requise.' });
  next();
}

/*
 * Owner or admin, judged on the verified token. The role is re-read from the
 * database so a promotion or demotion takes effect without re-issuing tokens.
 */
/*
 * Timetable and attendance are staff-managed: professors, administration and
 * admins only. Role comes from the database, never from the request.
 */
async function canManageAcademic(auth) {
  if (!auth?.email) return false;
  const me = await User.findOne({ email: String(auth.email).toLowerCase() });
  return Boolean(me && ['professor', 'administration', 'admin'].includes(me.role));
}

async function requireAdmin(req, res, next) {
  if (!req.auth?.email) return res.status(401).json({ error: 'Authentification requise.' });
  const me = await User.findOne({ email: String(req.auth.email).toLowerCase() });
  if (!me || me.role !== 'admin') return res.status(403).json({ error: 'Réservé aux administrateurs.' });
  next();
}

/* The caller's own account, or an admin acting on someone else's. */
async function isSelfOrAdmin(auth, targetId) {
  if (!auth?.email) return false;
  const me = await User.findOne({ email: String(auth.email).toLowerCase() });
  if (!me) return false;
  return me.role === 'admin' || String(me._id) === String(targetId);
}

async function canModify(auth, ownerEmail) {
  if (!auth?.email) return false;
  const me = await User.findOne({ email: String(auth.email).toLowerCase() });
  if (!me) return false;
  if (me.role === 'admin') return true;
  return ownerEmail && me.email.toLowerCase() === String(ownerEmail).toLowerCase();
}

// ════════════════════════════════════════════════════════════════════════════
// SCHEMAS
// ════════════════════════════════════════════════════════════════════════════
const UserSchema = new mongoose.Schema({
  email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
  name:       { type: String, required: true },
  picture:    String,
  role:       { type: String, enum: ['student','professor','club_member','administration','admin', null], default: null },
  studentId:  String,
  year:       String,
  section:    String,
  speciality: { type: String, enum: ['CS','AI','IOT', null, ''], default: null },
  clubEmail:  String,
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
  // Midnight one week after the event's day. A TTL index on this field lets
  // MongoDB remove the event on its own — an event on 18 June disappears on
  // 25 June — instead of relying on someone opening the Events page.
  expiresAt:    { type: Date, index: { expires: 0 } },
});

/* Keep expiresAt in step with datetime on every write path. */
const EVENT_KEEP_DAYS = 7;   // an event stays visible a week past its date
function eventExpiry(datetime) {
  const d = new Date(datetime);
  if (isNaN(d)) return undefined;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + EVENT_KEEP_DAYS);
  return d;
}
EventSchema.pre('validate', function (next) {
  if (this.datetime) this.expiresAt = eventExpiry(this.datetime);
  next();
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
  // Same TTL mechanism as events: an article is removed 15 days after it was
  // published, so the feed stays current without anyone pruning it by hand.
  expiresAt:   { type: Date, index: { expires: 0 } },
});

const NEWS_KEEP_DAYS = 15;
function newsExpiry(publishedAt) {
  const d = new Date(publishedAt || Date.now());
  if (isNaN(d)) return undefined;
  d.setDate(d.getDate() + NEWS_KEEP_DAYS);
  return d;
}
NewsSchema.pre('validate', function (next) {
  this.expiresAt = newsExpiry(this.publishedAt);
  next();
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
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token manquant.' });

    console.log(`🔑 [AUTH_START] Received login attempt...`);

    let ticket;
    try {
      ticket = await client.verifyIdToken({ idToken: token, audience: GOOGLE_CLIENT_ID });
    } catch (verifyErr) {
      // Fallback: verify without audience check
      try {
        ticket = await client.verifyIdToken({ idToken: token });
      } catch (e2) {
        console.error('Token verification failed:', e2.message);
        return res.status(401).json({ error: 'Token Google invalide. Vérifiez GOOGLE_CLIENT_ID dans votre .env' });
      }
    }

    const payload   = ticket.getPayload();
    const email     = payload.email.toLowerCase();
    console.log(`📧 [AUTH_INFO] Payload Email: ${email}, Name: ${payload.name}`);

    if (!email.endsWith('@estin.dz')) {
      console.warn(`🚫 [AUTH_BLOCKED] Non-ESTIN email attempt: ${email}`);
      return res.status(403).json({ error: 'Seuls les comptes @estin.dz sont autorisés.' });
    }

    const emailClass = classifyEmail(email);
    const autoRole = ['admin','administration'].includes(emailClass) ? emailClass
                   : emailClass === 'club_member' ? 'club_member'
                   : null;

    let user = await User.findOne({ email });
    if (!user) {
      const parsed = parseStudentEmail(email);
      const clubName = emailClass === 'club_member' ? email.split('@')[0].toUpperCase() : null;
      user = await User.create({
        email, name: payload.name || email.split('@')[0], picture: payload.picture,
        role: autoRole, clubName,
        year: parsed.year, section: parsed.section,
      });
      console.log(`✨ [AUTH_NEW_USER] Successfully created user: ${email}`);
      logUserAction('CREATED', user);
    } else {
      user.name     = payload.name;
      user.picture  = payload.picture;
      user.lastLogin = new Date();
      if (!user.role && autoRole) { user.role = autoRole; }
      await user.save();
      logUserAction('LOGIN', user);
    }

    const totalUsers = await User.countDocuments();
    console.log(`📈 Total users in database "${mongoose.connection.name}": ${totalUsers}`);

    res.json({
      success: true,
      token: signSession(user),
      emailClass,
      needsRoleSelection: !user.role,
      user: {
        id: user._id, email: user.email, name: user.name,
        picture: user.picture, role: user.role,
        year: user.year, section: user.section, speciality: user.speciality,
        department: user.department, title: user.title, clubName: user.clubName, clubEmail: user.clubEmail,
      },
    });
  } catch (err) {
    console.error('❌ [AUTH_CRITICAL_ERROR]:', err);
    res.status(500).json({ error: 'Erreur serveur lors de l\'authentification. Veuillez réessayer.' });
  }
});

app.put('/api/auth/role', requireAuth, async (req, res) => {
  try {
    const { role, department, year, section, speciality, studentId, title, clubEmail } = req.body;
    // Role selection is self-service: the account comes from the verified token,
    // never from the body, so one user cannot rewrite another's role.
    const userId = req.auth.sub;
    if (!['student','professor'].includes(role))
      return res.status(400).json({ error: 'Rôle invalide' });
    const update = { role, department, year, section, speciality, studentId, title };
    if (clubEmail) update.clubEmail = clubEmail;
    const user = await User.findByIdAndUpdate(userId, update, { new: true });
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });

    console.log(`✅ [ROLE_ASSIGNED] User: ${user.email} set role to: ${role}`);
    const count = await User.countDocuments();
    console.log(`📊 [DB_STATS] Total users in "${mongoose.connection.name}": ${count}`);

    res.json({ success: true, user: {
      id: user._id, email: user.email, name: user.name, picture: user.picture, role: user.role,
      year: user.year, section: user.section, speciality: user.speciality,
      department: user.department, title: user.title, clubEmail: user.clubEmail,
    }});
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/users/:id', requireAuth, async (req, res) => {
  try {
    if (!(await isSelfOrAdmin(req.auth, req.params.id)))
      return res.status(403).json({ error: 'Non autorisé.' });
    const user = await User.findById(req.params.id).select('-__v');
    if (!user) return res.status(404).json({ error: 'Not found' });
    res.json(user);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/users/:id', requireAuth, async (req, res) => {
  try {
    if (!(await isSelfOrAdmin(req.auth, req.params.id)))
      return res.status(403).json({ error: 'Non autorisé.' });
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
    const serverSecret = process.env.ADMIN_SECRET;
    
    if (!serverSecret) {
      return res.status(500).json({ error: 'ADMIN_SECRET is not defined in Render environment variables.' });
    }
    
    if (secret !== serverSecret) {
      return res.status(403).json({ error: 'Forbidden: Secret mismatch.' });
    }
    
    const user = await User.findOneAndUpdate({ email }, { role: 'admin' }, { new: true });
    if (!user) return res.status(404).json({ error: 'User not found. Have you logged in at least once?' });
    res.json({ success: true, user: { email: user.email, role: user.role } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    res.json(users);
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

app.post('/api/events', requireAuth, async (req, res) => {
  try {
    if (!(await canPublish(req.auth.email)))
      return res.status(403).json({ error: "Non autorisé à publier un événement." });
    const ev = await Event.create(req.body);
    res.status(201).json(ev);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/events/:id', async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ error: 'Not found' });
    if (!(await canModify(req.auth, ev.ownerEmail)))
      return res.status(403).json({ error: 'Non autorisé' });
    const allowed = ['title','description','kind','datetime','endDatetime','location'];
    const update  = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
    // findByIdAndUpdate skips pre('validate'), so move the expiry by hand when
    // the date changes — otherwise a rescheduled event keeps its old TTL.
    if (update.datetime) update.expiresAt = eventExpiry(update.datetime);
    const updated = await Event.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/events/:id', async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ error: 'Not found' });
    if (!(await canModify(req.auth, ev.ownerEmail)))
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

app.delete('/api/events/cleanup/past', async (req, res) => {
  try {
    // same rule as the TTL index: gone once its day is over
    const cutoff = new Date(); cutoff.setHours(0, 0, 0, 0);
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

app.post('/api/attendance', requireAuth, async (req, res) => {
  try {
    if (!(await canManageAcademic(req.auth)))
      return res.status(403).json({ error: "Non autorisé à enregistrer une présence." });
    const r = await Attendance.create(req.body);
    res.status(201).json(r);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/attendance/:id', async (req, res) => {
  try {
    const rec = await Attendance.findById(req.params.id);
    if (!rec) return res.status(404).json({ error: 'Not found' });
    if (!(await canModify(req.auth, rec.professorEmail)))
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
    if (!(await canModify(req.auth, rec.professorEmail)))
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

app.post('/api/lost-found', requireAuth, upload.single('photo'), async (req, res) => {
  try {
    const data = { ...req.body };
    if (req.file) {
      data.photoUrl = req.file.path;
      console.log("📁 File Uploaded to:", req.file.path);
    }
    const item = await LostFound.create(data);
    res.status(201).json(item);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/lost-found/:id', async (req, res) => {
  try {
    const item = await LostFound.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Not found' });
    const { autoResolve } = req.body;
    if (!autoResolve && !(await canModify(req.auth, item.contactEmail)))
      return res.status(403).json({ error: 'Non autorisé' });
    const allowed = ['title','description','category','location','status','resolvedAt'];
    const update  = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) update[k] = req.body[k]; });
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
    if (!(await canModify(req.auth, item.contactEmail)))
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

app.post('/api/news', requireAuth, async (req, res) => {
  try {
    if (!(await canPublish(req.auth.email)))
      return res.status(403).json({ error: "Non autorisé à publier un article." });
    const a = await News.create(req.body);
    res.status(201).json(a);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/news/:id', async (req, res) => {
  try {
    const article = await News.findById(req.params.id);
    if (!article) return res.status(404).json({ error: 'Not found' });
    if (!(await canModify(req.auth, article.authorEmail)))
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
    if (!(await canModify(req.auth, article.authorEmail)))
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

app.post('/api/schedule', requireAuth, async (req, res) => {
  try {
    if (!(await canManageAcademic(req.auth)))
      return res.status(403).json({ error: "Non autorisé à modifier l'emploi du temps." });
    // ownerEmail decides who may edit the slot later, so take it from the
    // verified token rather than the request body.
    const slot = await Schedule.create({ ...req.body, ownerEmail: req.auth.email });
    res.status(201).json(slot);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.put('/api/schedule/:id', async (req, res) => {
  try {
    const slot = await Schedule.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: 'Not found' });
    if (!(await canModify(req.auth, slot.ownerEmail)))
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
    if (!(await canModify(req.auth, slot.ownerEmail)))
      return res.status(403).json({ error: 'Non autorisé' });
    await Schedule.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ════════════════════════════════════════════════════════════════════════════
// GLOBAL JSON ERROR HANDLER — always returns JSON, never HTML
// ════════════════════════════════════════════════════════════════════════════
app.use((err, req, res, next) => {
  console.error('Express error:', err.stack || err.message);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ error: err.message || 'Erreur serveur interne.' });
});

// Catch-all for frontend routing — must be after API routes
if (fs.existsSync(distPath)) {
  app.get('*', (req, res) => {
    // Only serve index.html for non-API, non-Uploads routes
    if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      res.sendFile(path.join(distPath, 'index.html'));
    } else {
      res.status(404).json({ error: 'Route introuvable.' });
    }
  });
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀  Server running on port ${PORT}`));
