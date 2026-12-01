const fs = require("fs");
const http = require("http");
const path = require("path");

// Load .env if present (compatible with all Node.js versions)
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  try {
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch (err) {
    console.warn("Could not load .env file:", err.message);
  }
}

const express = require("express");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");
const session = require("express-session");
const { WebSocketServer, WebSocket } = require("ws");
const db = require("./db");

function getMailConfig() {
  const user = (process.env.MAIL_USER || "").trim();
  const pass = (process.env.MAIL_PASS || "").replace(/\s+/g, "");
  const notifyTo = (process.env.ADMIN_EMAIL || user).trim();
  return { user, pass, notifyTo };
}

function createTransporter(user, pass) {
  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

async function sendRegistrationEmails(alumnus, loginUrl) {
  const { user, pass, notifyTo } = getMailConfig();
  if (!user || !pass) {
    console.log(
      `[SMTP] Skipping registration emails for ${alumnus.email} (set MAIL_USER and MAIL_PASS in .env to enable SMTP)`
    );
    return;
  }

  const transporter = createTransporter(user, pass);

  const tasks = [
    {
      label: `welcome email to ${alumnus.email}`,
      promise: transporter.sendMail({
        from: `"AlumniConnect · Sukkur IBA" <${user}>`,
        to: alumnus.email,
        subject: "Welcome to the Alumni Community",
        text:
          `Hi ${alumnus.full_name},\n\n` +
          `Your registration was successful. You are now part of the AlumniConnect network.\n\n` +
          `You can sign in to view your profile and the alumni directory using your email (${alumnus.email}):\n` +
          `${loginUrl}\n\n` +
          `AlumniConnect — Sukkur IBA University`,
      }),
    },
  ];

  if (notifyTo) {
    tasks.push({
      label: `admin notification to ${notifyTo}`,
      promise: transporter.sendMail({
        from: `"AlumniConnect · Sukkur IBA" <${user}>`,
        to: notifyTo,
        subject: `New Alumni Registered: ${alumnus.full_name}`,
        text:
          `A new alumnus has registered on AlumniConnect:\n\n` +
          `Name: ${alumnus.full_name}\n` +
          `Email: ${alumnus.email}\n` +
          `Phone: ${alumnus.phone}\n` +
          `Student ID: ${alumnus.student_id}\n` +
          `Degree: ${alumnus.degree}\n` +
          `Department: ${alumnus.department}\n` +
          `Graduation Year: ${alumnus.graduation_year}\n` +
          `Designation: ${alumnus.current_job || "N/A"}\n` +
          `Organization: ${alumnus.company || "N/A"}\n` +
          `Location: ${alumnus.city}, ${alumnus.country}\n` +
          `Registered At: ${new Date().toISOString()}\n\n` +
          `Sign in to view directory: ${loginUrl}\n`,
      }),
    });
  }

  const results = await Promise.allSettled(tasks.map((t) => t.promise));
  results.forEach((res, idx) => {
    const label = tasks[idx].label;
    if (res.status === "fulfilled") {
      console.log(`[SMTP] Sent ${label}`);
    } else {
      console.error(
        `[SMTP] Failed ${label}:`,
        res.reason && res.reason.message ? res.reason.message : res.reason
      );
    }
  });
}

async function sendContactEmail(inquiry) {
  const { user, pass, notifyTo } = getMailConfig();
  if (!user || !pass || !notifyTo) {
    console.log(`[SMTP] Skipping contact inquiry email for ${inquiry.email}`);
    return;
  }
  const transporter = createTransporter(user, pass);
  await transporter.sendMail({
    from: `"AlumniConnect · Contact" <${user}>`,
    to: notifyTo,
    replyTo: inquiry.email,
    subject: `[${inquiry.topic}] ${inquiry.subject}`,
    text:
      `New contact inquiry on AlumniConnect:\n\n` +
      `Name: ${inquiry.full_name}\n` +
      `Email: ${inquiry.email}\n` +
      `Phone: ${inquiry.phone || "N/A"}\n` +
      `Topic: ${inquiry.topic}\n` +
      `Subject: ${inquiry.subject}\n\n` +
      `Message:\n${inquiry.message}\n`,
  });
}

function verifySmtpOnStartup() {
  const { user, pass, notifyTo } = getMailConfig();
  if (!user || !pass) {
    console.log("[SMTP] Not configured yet — add MAIL_USER and MAIL_PASS in .env to enable emails.");
    return;
  }
  createTransporter(user, pass)
    .verify()
    .then(() => {
      console.log(`[SMTP] Verified & ready (sender: ${user}, admin notify: ${notifyTo})`);
    })
    .catch((err) => {
      console.error(
        `[SMTP] Login/connection error for "${user}" (app password length: ${pass.length}):`,
        err.message
      );
    });
}

const app = express();
app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || "alumni-connect-dev-secret",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", maxAge: 24 * 60 * 60 * 1000 },
});

app.use(sessionMiddleware);
// Forward async errors to the error handler
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

app.use(
  wrap(async (req, res, next) => {
    if (req.secure && req.session && req.session.cookie) {
      req.session.cookie.sameSite = "none";
      req.session.cookie.secure = true;
    }
    res.locals.currentUser = req.session.userId
      ? {
          id: Number(req.session.userId),
          name: req.session.userName,
          department: req.session.userDept || "",
          graduation_year: req.session.userBatch || "",
          isDemoSession: Boolean(req.session.isDemoSession),
        }
      : null;
    res.locals.channels = db.CHANNELS;
    res.locals.demoAccounts = await db.getDemoAccounts();
    res.locals.currentPath = req.originalUrl || "/";
    next();
  })
);

const message = (res, status, title, text, type) =>
  res.status(status).render("message", { active: "register", title, text, type });

const ensureViewerSession = wrap(async (req, res, next) => {
  if (!req.session.userId) {
    const demoUser = await db.getDefaultDemoUser();
    if (demoUser) {
      req.session.userId = demoUser.id;
      req.session.userName = demoUser.full_name;
      req.session.userDept = demoUser.department;
      req.session.userBatch = demoUser.graduation_year;
      req.session.isDemoSession = true;
    }
  }
  if (req.session.userId) {
    res.locals.currentUser = {
      id: Number(req.session.userId),
      name: req.session.userName,
      department: req.session.userDept || "",
      graduation_year: req.session.userBatch || "",
      isDemoSession: Boolean(req.session.isDemoSession),
    };
  }
  next();
});

// ---- Real-Time WebSocket Presence & Chat Hub ----
const connectedUsers = new Map(); // userId -> Set<WebSocket>

function getOnlineUserIds() {
  return Array.from(connectedUsers.keys());
}

function canAccessRoom(userId, roomKey) {
  if (!roomKey || typeof roomKey !== "string") return false;
  if (db.isValidChannel(roomKey)) return true;
  if (roomKey.startsWith("dm:")) {
    const parts = roomKey.split(":");
    if (parts.length !== 3) return false;
    const a = Number(parts[1]);
    const b = Number(parts[2]);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0 || a === b) {
      return false;
    }
    return Number(userId) === a || Number(userId) === b;
  }
  return false;
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastPresence() {
  const payload = {
    type: "presence:update",
    onlineUserIds: getOnlineUserIds(),
  };
  for (const sockets of connectedUsers.values()) {
    for (const client of sockets) {
      sendJson(client, payload);
    }
  }
}

function broadcastChatMessage(roomKey, messageRecord, clientMsgId = null) {
  const payload = {
    type: "message:new",
    roomKey,
    clientMsgId,
    message: messageRecord,
  };

  if (roomKey.startsWith("dm:")) {
    const [, aStr, bStr] = roomKey.split(":");
    const targets = new Set([Number(aStr), Number(bStr)]);
    for (const targetId of targets) {
      const sockets = connectedUsers.get(targetId);
      if (!sockets) continue;
      for (const client of sockets) {
        sendJson(client, payload);
      }
    }
    return;
  }

  for (const sockets of connectedUsers.values()) {
    for (const client of sockets) {
      sendJson(client, payload);
    }
  }
}

// ---- Session: Login & Demo Quick Sign-In ----
app.get(
  "/login",
  wrap(async (req, res) => {
    const demoUsers = await db.getDemoHighlights();
    res.render("login", { active: "login", error: null, email: "", demoUsers });
  })
);

app.post(
  "/login",
  wrap(async (req, res) => {
    const email = (req.body.email || "").trim();
    const password = req.body.password || "";
    if (!email || !password) {
      const demoUsers = await db.getDemoHighlights();
      return res.status(400).render("login", {
        active: "login",
        error: "Enter both your email address and password.",
        email,
        demoUsers,
      });
    }
    const [rows] = await db.query(
      "SELECT id, full_name, department, graduation_year, password FROM alumni WHERE email = ?",
      [email]
    );
    const user = rows[0];
    const ok = user && (await bcrypt.compare(password, user.password));
    if (!ok) {
      const demoUsers = await db.getDemoHighlights();
      return res.status(401).render("login", {
        active: "login",
        error: "Email or password is incorrect.",
        email,
        demoUsers,
      });
    }
    req.session.userId = user.id;
    req.session.userName = user.full_name;
    req.session.userDept = user.department;
    req.session.userBatch = user.graduation_year;
    req.session.isDemoSession = false;
    res.redirect("/");
  })
);

app.post(
  "/login/demo",
  wrap(async (req, res) => {
    const demoId = parseInt(req.body.userId, 10);
    if (!(demoId > 0)) return res.redirect("/");
    const [rows] = await db.query(
      "SELECT id, full_name, email, department, graduation_year FROM alumni WHERE id = ?",
      [demoId]
    );
    const user = rows[0];
    if (!user || !String(user.email || "").endsWith("@alumni.iba.edu.pk")) {
      return res.redirect("/");
    }
    req.session.userId = user.id;
    req.session.userName = user.full_name;
    req.session.userDept = user.department;
    req.session.userBatch = user.graduation_year;
    req.session.isDemoSession = true;

    const rawReturn = String(req.body.returnTo || "").trim();
    const safeReturn =
      rawReturn.startsWith("/") && !rawReturn.startsWith("//") && rawReturn !== "/login"
        ? rawReturn
        : "/";
    res.redirect(safeReturn);
  })
);

app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
});

// ---- Dashboard ----
app.get(
  "/",
  ensureViewerSession,
  wrap(async (req, res) => {
    const { s, latest, departments } = await db.getDashboardData();
    const onlineCount = getOnlineUserIds().length;
    res.render("index", {
      active: "dashboard",
      s,
      latest,
      departments,
      onlineCount,
    });
  })
);

// ---- Alumni & Users Directory ----
app.get(
  "/alumni",
  ensureViewerSession,
  wrap(async (req, res) => {
    const q = (req.query.q || "").trim();
    const department = (req.query.department || "").trim();
    const year = (req.query.year || "").trim();
    const viewMode = req.query.view === "cards" ? "cards" : "table";

    const { rows, departments, years } = await db.getDirectory({ q, department, year });
    res.render("alumni", {
      active: "alumni",
      q,
      department,
      year,
      viewMode,
      rows,
      departments,
      years,
      onlineUserIds: getOnlineUserIds(),
    });
  })
);

// ---- Real-Time Chat Workspace ----
app.get(
  "/chat",
  ensureViewerSession,
  wrap(async (req, res) => {
    const myId = Number(req.session.userId);
    const { rows: allAlumni } = await db.getDirectory();
    const peers = allAlumni.filter((a) => Number(a.id) !== myId);

    let activeRoom = "channel:general";
    const requestedUserId = parseInt(req.query.user, 10);
    const requestedRoom = (req.query.room || "").trim();

    if (requestedUserId > 0 && requestedUserId !== myId) {
      const exists = peers.some((p) => Number(p.id) === requestedUserId);
      if (exists) {
        activeRoom = db.dmRoomKey(myId, requestedUserId);
      }
    } else if (requestedRoom && canAccessRoom(myId, requestedRoom)) {
      activeRoom = requestedRoom;
    }

    const initialMessages = await db.getChatMessages(activeRoom, 100);
    const roomSummaries = await db.getRoomSummariesForUser(myId);

    res.render("chat", {
      active: "chat",
      peers,
      activeRoom,
      initialMessages,
      roomSummaries,
      onlineUserIds: getOnlineUserIds(),
    });
  })
);

app.get(
  "/api/chat/messages",
  ensureViewerSession,
  wrap(async (req, res) => {
    const roomKey = (req.query.room || "").trim();
    if (!canAccessRoom(req.session.userId, roomKey)) {
      return res.status(403).json({ error: "Access denied for this conversation" });
    }
    const messages = await db.getChatMessages(roomKey, 100);
    res.json({ roomKey, messages });
  })
);

app.post(
  "/api/chat/messages",
  ensureViewerSession,
  wrap(async (req, res) => {
    const roomKey = (req.body.roomKey || "").trim();
    const body = String(req.body.body || "").trim().slice(0, 2000);
    if (!canAccessRoom(req.session.userId, roomKey)) {
      return res.status(403).json({ error: "Access denied for this conversation" });
    }
    if (!body) {
      return res.status(400).json({ error: "Message body cannot be empty" });
    }
    const saved = await db.addChatMessage({
      roomKey,
      senderId: Number(req.session.userId),
      senderName: req.session.userName,
      body,
    });
    broadcastChatMessage(roomKey, saved, req.body.clientMsgId || null);
    res.status(201).json({ message: saved });
  })
);

app.get("/api/presence", ensureViewerSession, (req, res) => {
  res.json({ onlineUserIds: getOnlineUserIds() });
});

// ---- Profile Dossier & Own Profile Update ----
app.get(
  ["/profile", "/profile/:id"],
  ensureViewerSession,
  wrap(async (req, res) => {
    const requestedId = parseInt(req.params.id, 10);
    const targetId = requestedId > 0 ? requestedId : Number(req.session.userId);
    let [rows] = await db.query("SELECT * FROM alumni WHERE id = ?", [targetId]);
    if (!rows.length && !(requestedId > 0)) {
      [rows] = await db.query("SELECT * FROM alumni ORDER BY id DESC LIMIT 1");
    }
    const person = rows[0] || null;
    const isOwnProfile = Boolean(person && Number(person.id) === Number(req.session.userId));
    const isOnline = Boolean(person && getOnlineUserIds().includes(Number(person.id)));
    const updated = req.query.updated === "1";

    res.render("profile", {
      active: "profile",
      person,
      isOwnProfile,
      isOnline,
      updated,
    });
  })
);

app.post(
  "/profile",
  ensureViewerSession,
  wrap(async (req, res) => {
    const phone = (req.body.phone || "").trim().slice(0, 20);
    const current_job = (req.body.current_job || "").trim().slice(0, 150);
    const company = (req.body.company || "").trim().slice(0, 150);
    const city = (req.body.city || "").trim().slice(0, 100);
    const country = (req.body.country || "").trim().slice(0, 100);
    const address = (req.body.address || "").trim().slice(0, 500);
    const bio = (req.body.bio || "").trim().slice(0, 600);

    if (!phone || !city || !country) {
      return message(
        res,
        400,
        "Missing information",
        "Phone, city, and country are required when updating your profile.",
        "error"
      );
    }

    await db.query(
      `UPDATE alumni SET phone = ?, current_job = ?, company = ?, city = ?, country = ?, address = ?, bio = ? WHERE id = ?`,
      [phone, current_job, company, city, country, address, bio, Number(req.session.userId)]
    );

    res.redirect("/profile?updated=1");
  })
);

// ---- Contact Alumni Office & Inquiries ----
const OFFICE_CONTACTS = [
  {
    title: "Alumni Relations Office",
    email: "alumni@iba-suk.edu.pk",
    phone: "+92-71-5644200",
    hours: "Mon–Fri · 09:00–17:00 PKT",
    location: "Admin Block, Ground Floor · Sukkur IBA Campus",
  },
  {
    title: "Career & Placement Cell",
    email: "careers@iba-suk.edu.pk",
    phone: "+92-71-5644235",
    hours: "Mon–Fri · 09:00–16:30 PKT",
    location: "Student Facilitation Center · Room 104",
  },
  {
    title: "Regional Chapters Desk",
    email: "chapters@alumni.iba.edu.pk",
    phone: "+92-300-8241910",
    hours: "Karachi · Lahore · Islamabad · Dubai",
    location: "Nisar Ahmed Siddiqui Road, Sukkur 65200",
  },
];

app.get(
  "/contact",
  ensureViewerSession,
  wrap(async (req, res) => {
    let prefill = {
      full_name: "",
      email: "",
      phone: "",
      topic: "General Inquiry",
      subject: "",
      message: "",
    };

    if (req.session.userId) {
      const [rows] = await db.query(
        "SELECT full_name, email, phone FROM alumni WHERE id = ?",
        [Number(req.session.userId)]
      );
      if (rows[0]) {
        prefill.full_name = rows[0].full_name || "";
        prefill.email = rows[0].email || "";
        prefill.phone = rows[0].phone || "";
      }
    }

    const inquiries = req.session.userId
      ? await db.getContactInquiries(Number(req.session.userId))
      : await db.getContactInquiries();

    res.render("contact", {
      active: "contact",
      officeContacts: OFFICE_CONTACTS,
      inquiries,
      formData: prefill,
      error: null,
      sent: req.query.sent === "1",
    });
  })
);

app.post(
  "/contact",
  ensureViewerSession,
  wrap(async (req, res) => {
    const formData = {
      full_name: (req.body.full_name || "").toString().trim().slice(0, 100),
      email: (req.body.email || "").toString().trim().slice(0, 100),
      phone: (req.body.phone || "").toString().trim().slice(0, 30),
      topic: (req.body.topic || "General Inquiry").toString().trim().slice(0, 80),
      subject: (req.body.subject || "").toString().trim().slice(0, 150),
      message: (req.body.message || "").toString().trim().slice(0, 2000),
    };

    const inquiries = req.session.userId
      ? await db.getContactInquiries(Number(req.session.userId))
      : [];

    if (!formData.full_name || !formData.email || !formData.subject || !formData.message) {
      return res.status(400).render("contact", {
        active: "contact",
        officeContacts: OFFICE_CONTACTS,
        inquiries,
        formData,
        error: "Please fill in your name, email address, subject, and message.",
        sent: false,
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      return res.status(400).render("contact", {
        active: "contact",
        officeContacts: OFFICE_CONTACTS,
        inquiries,
        formData,
        error: "Please enter a valid email address.",
        sent: false,
      });
    }

    const saved = await db.addContactInquiry({
      userId: req.session.userId ? Number(req.session.userId) : null,
      ...formData,
    });

    sendContactEmail(saved).catch((err) =>
      console.error("Contact email failed:", err.message)
    );

    if (!req.session.userId) {
      return res.render("contact", {
        active: "contact",
        officeContacts: OFFICE_CONTACTS,
        inquiries: [saved],
        formData: {
          full_name: "",
          email: "",
          phone: "",
          topic: "General Inquiry",
          subject: "",
          message: "",
        },
        error: null,
        sent: true,
      });
    }

    res.redirect("/contact?sent=1");
  })
);

// ---- Registration ----
app.get("/register", (req, res) =>
  res.render("register", { active: "register" })
);

app.post(
  "/register",
  wrap(async (req, res) => {
    const f = {};
    for (const k of [
      "full_name",
      "email",
      "phone",
      "gender",
      "date_of_birth",
      "student_id",
      "degree",
      "department",
      "graduation_year",
      "current_job",
      "company",
      "city",
      "country",
      "address",
      "bio",
      "password",
    ]) {
      f[k] = (req.body[k] || "").toString().trim();
    }

    const required = [
      "full_name",
      "email",
      "phone",
      "gender",
      "date_of_birth",
      "student_id",
      "degree",
      "department",
      "graduation_year",
      "city",
      "country",
      "password",
    ];
    if (required.some((k) => f[k] === ""))
      return message(
        res,
        400,
        "Missing information",
        "Please fill all required fields.",
        "error"
      );
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email))
      return message(
        res,
        400,
        "Invalid email",
        "Please enter a valid email address.",
        "error"
      );
    if (f.password.length < 6)
      return message(
        res,
        400,
        "Weak password",
        "Password must be at least 6 characters.",
        "error"
      );

    const [dup] = await db.query("SELECT id FROM alumni WHERE email = ?", [f.email]);
    if (dup.length)
      return message(
        res,
        409,
        "Already registered",
        "This email address is already registered.",
        "error"
      );

    const hash = await bcrypt.hash(f.password, 10);
    const [result] = await db.query(
      `INSERT INTO alumni (full_name, email, phone, gender, date_of_birth, student_id, degree,
        department, graduation_year, current_job, company, city, country, address, bio, password)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        f.full_name,
        f.email,
        f.phone,
        f.gender,
        f.date_of_birth,
        f.student_id,
        f.degree,
        f.department,
        Number(f.graduation_year),
        f.current_job,
        f.company,
        f.city,
        f.country,
        f.address,
        f.bio,
        hash,
      ]
    );

    req.session.userId = result.insertId;
    req.session.userName = f.full_name;
    req.session.userDept = f.department;
    req.session.userBatch = Number(f.graduation_year);
    req.session.isDemoSession = false;

    const protocol = req.headers["x-forwarded-proto"] || req.protocol || "http";
    const host = req.get("host") || `localhost:${PORT}`;
    const loginUrl = `${protocol}://${host}/login`;

    sendRegistrationEmails(f, loginUrl)
      .then(() =>
        console.log(
          `Registration emails sent (alumnus: ${f.email}, admin: ${getMailConfig().notifyTo})`
        )
      )
      .catch((err) => console.error(`Email failed for ${f.email}:`, err.message));

    message(
      res,
      200,
      "Registration successful",
      `Welcome to the Alumni Community, ${f.full_name}!`,
      "success"
    );
  })
);

// 404 and error handlers
app.use((req, res) =>
  message(
    res,
    404,
    "Page not found",
    "The page you requested does not exist.",
    "error"
  )
);
app.use((err, req, res, next) => {
  console.error(err);
  message(
    res,
    500,
    "Server error",
    "Something went wrong. Please try again.",
    "error"
  );
});

// ---- Attach HTTP + WebSocket Server on Same Port ----
const PORT = process.env.PORT || 3000;
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  let pathname = "";
  try {
    pathname = new URL(req.url, "http://localhost").pathname;
  } catch {
    socket.destroy();
    return;
  }

  if (pathname !== "/ws") {
    socket.destroy();
    return;
  }

  const noopRes = {
    getHeader: () => undefined,
    setHeader: () => {},
    writeHead: () => {},
    end: () => {},
  };

  sessionMiddleware(req, noopRes, async () => {
    try {
      if (!req.session || !req.session.userId) {
        const demoUser = await db.getDefaultDemoUser();
        if (!demoUser) {
          socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
          socket.destroy();
          return;
        }
        req.session = req.session || {};
        req.session.userId = demoUser.id;
        req.session.userName = demoUser.full_name;
        req.session.userDept = demoUser.department;
        req.session.userBatch = demoUser.graduation_year;
        req.session.isDemoSession = true;
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    } catch (err) {
      console.error("WS upgrade error:", err);
      socket.destroy();
    }
  });
});

wss.on("connection", (ws, req) => {
  const userId = Number(req.session.userId);
  const userName = req.session.userName || "Alumnus";
  ws.userId = userId;
  ws.userName = userName;
  ws.activeRoom = null;

  if (!connectedUsers.has(userId)) {
    connectedUsers.set(userId, new Set());
  }
  connectedUsers.get(userId).add(ws);
  broadcastPresence();

  ws.on("message", async (raw) => {
    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!data || typeof data !== "object") return;

    if (data.type === "room:join") {
      const roomKey = String(data.roomKey || "").trim();
      if (!canAccessRoom(userId, roomKey)) {
        sendJson(ws, { type: "error", message: "Unauthorized room" });
        return;
      }
      ws.activeRoom = roomKey;
      try {
        const messages = await db.getChatMessages(roomKey, 100);
        sendJson(ws, { type: "history:sync", roomKey, messages });
      } catch (err) {
        console.error("WS room:join error:", err);
      }
      return;
    }

    if (data.type === "message:send") {
      const roomKey = String(data.roomKey || "").trim();
      const body = String(data.body || "").trim().slice(0, 2000);
      if (!canAccessRoom(userId, roomKey) || !body) return;
      try {
        const saved = await db.addChatMessage({
          roomKey,
          senderId: userId,
          senderName: userName,
          body,
        });
        broadcastChatMessage(roomKey, saved, data.clientMsgId || null);
      } catch (err) {
        console.error("WS message:send error:", err);
      }
      return;
    }

    if (data.type === "typing") {
      const roomKey = String(data.roomKey || "").trim();
      if (!canAccessRoom(userId, roomKey)) return;
      const payload = {
        type: "typing:update",
        roomKey,
        userId,
        userName,
        isTyping: Boolean(data.isTyping),
      };
      if (roomKey.startsWith("dm:")) {
        const [, aStr, bStr] = roomKey.split(":");
        const otherId = Number(aStr) === userId ? Number(bStr) : Number(aStr);
        const sockets = connectedUsers.get(otherId);
        if (sockets) {
          for (const client of sockets) {
            if (client.activeRoom === roomKey) sendJson(client, payload);
          }
        }
      } else {
        for (const [uid, sockets] of connectedUsers.entries()) {
          if (uid === userId) continue;
          for (const client of sockets) {
            if (client.activeRoom === roomKey) sendJson(client, payload);
          }
        }
      }
    }
  });

  ws.on("close", () => {
    const sockets = connectedUsers.get(userId);
    if (sockets) {
      sockets.delete(ws);
      if (sockets.size === 0) {
        connectedUsers.delete(userId);
      }
    }
    broadcastPresence();
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Alumni system running at http://0.0.0.0:${PORT}`);
  verifySmtpOnStartup();
});
