const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const db = new Database(path.join(__dirname, "data", "buzzbyte.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    birth_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    body TEXT NOT NULL,
    sensitive INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL REFERENCES users(id),
    recipient_id INTEGER NOT NULL REFERENCES users(id),
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-development-secret-before-deploying",
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 1000 * 60 * 60 * 24 }
}));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }));

const publicDir = path.join(__dirname, "public");
const pageFiles = new Set(["/", "/index.html", "/login.html", "/signup.html"]);
app.use("/css", express.static(path.join(publicDir, "css")));
app.use("/js", express.static(path.join(publicDir, "js")));
app.get("/favicon.svg", (_req, res) => res.sendFile(path.join(publicDir, "favicon.svg")));

function currentUser(req) {
  if (!req.session.userId) return null;
  return db.prepare("SELECT id, name, email, birth_date FROM users WHERE id = ?").get(req.session.userId) || null;
}
function ageFromBirthDate(value) {
  const birth = new Date(value + "T00:00:00");
  if (!value || Number.isNaN(birth.getTime()) || birth > new Date()) return -1;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age--;
  return age;
}
function requireAuth(req, res, next) {
  if (!currentUser(req)) return res.status(401).json({ error: "Please log in to continue." });
  next();
}
app.get("/api/me", (req, res) => {
  const user = currentUser(req);
  if (!user) return res.json({ user: null });
  res.json({ user: { ...user, age: ageFromBirthDate(user.birth_date) } });
});

app.post("/api/auth/signup", async (req, res) => {
  const { name, email, password, birthDate } = req.body;
  if (!name?.trim() || !email?.trim() || !password || !birthDate) return res.status(400).json({ error: "Complete all fields." });
  const age = ageFromBirthDate(birthDate);
  if (age < 16) return res.status(403).json({ error: "BuzzByte is available only to people aged 16 and older." });
  if (password.length < 10) return res.status(400).json({ error: "Use a password with at least 10 characters." });
  try {
    const hash = await bcrypt.hash(password, 12);
    const result = db.prepare("INSERT INTO users (name, email, password_hash, birth_date) VALUES (?, ?, ?, ?)")
      .run(name.trim(), email.trim().toLowerCase(), hash, birthDate);
    req.session.userId = Number(result.lastInsertRowid);
    res.status(201).json({ ok: true });
  } catch (e) {
    if (String(e.code).includes("SQLITE_CONSTRAINT")) return res.status(409).json({ error: "That email is already registered." });
    res.status(500).json({ error: "Could not create account." });
  }
});
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE").get(email || "");
  if (!user || !(await bcrypt.compare(password || "", user.password_hash))) return res.status(401).json({ error: "Email or password is incorrect." });
  req.session.userId = user.id;
  res.json({ ok: true });
});
app.post("/api/auth/logout", (req, res) => req.session.destroy(() => res.json({ ok: true })));

app.get("/api/posts", requireAuth, (req, res) => {
  const viewer = currentUser(req);
  const posts = db.prepare(`
    SELECT posts.id, posts.body, posts.sensitive, posts.created_at, users.name
    FROM posts JOIN users ON users.id = posts.user_id ORDER BY posts.id DESC
  `).all();
  res.json({ posts: posts.map(p => {
    const locked = !!p.sensitive && ageFromBirthDate(viewer.birth_date) < 18;
    return { ...p, body: locked ? null : p.body, sensitive: !!p.sensitive, locked };
  }) });
});
app.post("/api/posts", requireAuth, (req, res) => {
  const body = String(req.body.body || "").trim();
  if (!body) return res.status(400).json({ error: "Write something before posting." });
  const result = db.prepare("INSERT INTO posts (user_id, body, sensitive) VALUES (?, ?, ?)")
    .run(req.session.userId, body.slice(0, 2000), req.body.sensitive ? 1 : 0);
  res.status(201).json({ id: result.lastInsertRowid });
});
app.get("/api/messages", requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT m.id, m.body, m.created_at, u.name AS sender
    FROM messages m JOIN users u ON u.id = m.sender_id
    WHERE m.sender_id = ? OR m.recipient_id = ? ORDER BY m.id DESC LIMIT 100
  `).all(req.session.userId, req.session.userId);
  res.json({ messages: rows });
});
app.post("/api/messages", requireAuth, (req, res) => {
  const recipient = Number(req.body.recipientId);
  const body = String(req.body.body || "").trim();
  if (!recipient || !body) return res.status(400).json({ error: "Choose a recipient and write a message." });
  if (!db.prepare("SELECT id FROM users WHERE id = ?").get(recipient)) return res.status(404).json({ error: "Recipient not found." });
  db.prepare("INSERT INTO messages (sender_id, recipient_id, body) VALUES (?, ?, ?)").run(req.session.userId, recipient, body.slice(0, 2000));
  res.status(201).json({ ok: true });
});

// All app pages are private. Only signup/login/landing and static assets are public.
app.get(["/", "/index.html", "/login.html", "/signup.html"], (req, res) => {
  const requested = req.path === "/" ? "/index.html" : req.path;
  if (requested === "/index.html" && currentUser(req)) return res.redirect("/home.html");
  res.sendFile(path.join(publicDir, requested));
});
const privatePages = ["home", "messages", "profile", "reels", "post", "search"];
for (const page of privatePages) {
  app.get(`/${page}.html`, (req, res) => {
    if (!currentUser(req)) return res.redirect("/login.html?next=" + encodeURIComponent(`/${page}.html`));
    res.sendFile(path.join(publicDir, `${page}.html`));
  });
}
app.get("/api/sensitive-access", requireAuth, (req, res) => {
  const user = currentUser(req);
  res.json({ allowed: ageFromBirthDate(user.birth_date) >= 18 });
});
app.use((req, res) => res.status(404).send("Not found"));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`BuzzByte running at http://localhost:${port}`));
