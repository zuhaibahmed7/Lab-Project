const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const CHANNELS = [
  {
    key: "channel:general",
    slug: "general",
    name: "General Lounge",
    description: "Campus updates, introductions, and alumni announcements",
  },
  {
    key: "channel:careers",
    slug: "careers",
    name: "Careers & Referrals",
    description: "Job openings, interview prep, and mentorship referrals",
  },
  {
    key: "channel:engineering",
    slug: "engineering",
    name: "Engineering & Tech",
    description: "Architecture, AI, cloud, and product engineering",
  },
  {
    key: "channel:chapters",
    slug: "chapters",
    name: "City Chapters",
    description: "Sukkur, Karachi, Lahore, Islamabad, and Dubai meetups",
  },
];

// Pre-computed hash for "demo1234" so startup is fast and deterministic
const DEMO_PASSWORD_HASH = bcrypt.hashSync("demo1234", 10);

function daysAgo(n, hoursOffset = 0) {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000 - hoursOffset * 60 * 60 * 1000);
}

function minutesAgo(n) {
  return new Date(Date.now() - n * 60 * 1000);
}

function createInitialMockAlumni() {
  return [
    {
      id: 1,
      full_name: "Ayesha Siddiqui",
      email: "ayesha.siddiqui@alumni.iba.edu.pk",
      phone: "0300-8241910",
      gender: "Female",
      date_of_birth: "1998-04-14",
      student_id: "021-16-0142",
      degree: "BS Computer Science",
      department: "Computer Science",
      graduation_year: 2020,
      current_job: "Senior Software Engineer",
      company: "Systems Limited",
      city: "Karachi",
      country: "Pakistan",
      address: "Clifton Block 5, Karachi",
      bio: "Building distributed fintech platforms. Happy to review resumes and refer CS/SE graduates.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(45),
    },
    {
      id: 2,
      full_name: "Bilal Memon",
      email: "bilal.memon@alumni.iba.edu.pk",
      phone: "+971-50-4821904",
      gender: "Male",
      date_of_birth: "1996-09-22",
      student_id: "021-15-0089",
      degree: "MBA",
      department: "Business Administration",
      graduation_year: 2019,
      current_job: "Product Manager",
      company: "Careem",
      city: "Dubai",
      country: "UAE",
      address: "Dubai Internet City, Dubai",
      bio: "Leading marketplace growth and rider payments across MENA. Organizing the Dubai alumni chapter.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(38),
    },
    {
      id: 3,
      full_name: "Sana Qureshi",
      email: "sana.qureshi@alumni.iba.edu.pk",
      phone: "0333-5120844",
      gender: "Female",
      date_of_birth: "1997-11-03",
      student_id: "021-17-0205",
      degree: "MS Computer Science",
      department: "Computer Science",
      graduation_year: 2021,
      current_job: "Lead Data Scientist",
      company: "Afiniti",
      city: "Islamabad",
      country: "Pakistan",
      address: "Sector F-7/2, Islamabad",
      bio: "Working on applied reinforcement learning and conversational routing systems.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(29),
    },
    {
      id: 4,
      full_name: "Hamza Shaikh",
      email: "hamza.shaikh@alumni.iba.edu.pk",
      phone: "0321-4091123",
      gender: "Male",
      date_of_birth: "1995-07-19",
      student_id: "021-14-0051",
      degree: "BS Software Engineering",
      department: "Software Engineering",
      graduation_year: 2018,
      current_job: "Cloud Solutions Architect",
      company: "Contour Software",
      city: "Lahore",
      country: "Pakistan",
      address: "Gulberg III, Lahore",
      bio: "Helping engineering teams migrate legacy monoliths to resilient Kubernetes architectures.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(21),
    },
    {
      id: 5,
      full_name: "Zainab Bhutto",
      email: "zainab.bhutto@alumni.iba.edu.pk",
      phone: "0301-7312098",
      gender: "Female",
      date_of_birth: "2000-02-11",
      student_id: "021-18-0318",
      degree: "BS Computer Science",
      department: "Electrical Engineering",
      graduation_year: 2022,
      current_job: "Embedded Systems Engineer",
      company: "Bentley Systems",
      city: "Sukkur",
      country: "Pakistan",
      address: "Airport Road, Sukkur",
      bio: "Designing smart-grid telemetry hardware and industrial IoT firmware in Sukkur.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(15),
    },
    {
      id: 6,
      full_name: "Usman Talpur",
      email: "usman.talpur@alumni.iba.edu.pk",
      phone: "0345-2984410",
      gender: "Male",
      date_of_birth: "2001-05-27",
      student_id: "021-19-0114",
      degree: "BS Information Technology",
      department: "Information Technology",
      graduation_year: 2023,
      current_job: "Cybersecurity Analyst",
      company: "HBL Digital",
      city: "Karachi",
      country: "Pakistan",
      address: "DHA Phase 6, Karachi",
      bio: "Focused on cloud security posture, threat hunting, and SOC automation.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(10),
    },
    {
      id: 7,
      full_name: "Fariha Laghari",
      email: "fariha.laghari@alumni.iba.edu.pk",
      phone: "0312-8840219",
      gender: "Female",
      date_of_birth: "1998-08-30",
      student_id: "021-16-0277",
      degree: "BS Software Engineering",
      department: "Software Engineering",
      graduation_year: 2020,
      current_job: "Frontend Tech Lead",
      company: "Folio3",
      city: "Karachi",
      country: "Pakistan",
      address: "PECHS Block 2, Karachi",
      bio: "Passionate about accessible design systems, TypeScript tooling, and mentoring junior devs.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(8),
    },
    {
      id: 8,
      full_name: "Maham Soomro",
      email: "maham.soomro@alumni.iba.edu.pk",
      phone: "0306-4419283",
      gender: "Female",
      date_of_birth: "2002-01-16",
      student_id: "021-20-0092",
      degree: "BS Artificial Intelligence",
      department: "Computer Science",
      graduation_year: 2024,
      current_job: "AI Research Engineer",
      company: "Arbisoft",
      city: "Lahore",
      country: "Pakistan",
      address: "Johar Town, Lahore",
      bio: "Researching multilingual NLP and document extraction pipelines.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(5),
    },
    {
      id: 9,
      full_name: "Saad Mahar",
      email: "saad.mahar@alumni.iba.edu.pk",
      phone: "0331-9023114",
      gender: "Male",
      date_of_birth: "1999-12-08",
      student_id: "021-17-0163",
      degree: "MBA",
      department: "Business Administration",
      graduation_year: 2021,
      current_job: "Senior Financial Analyst",
      company: "Meezan Bank",
      city: "Karachi",
      country: "Pakistan",
      address: "Bahadurabad, Karachi",
      bio: "Corporate treasury & Islamic capital markets. Always glad to connect with BBA/MBA alumni.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(3),
    },
    {
      id: 10,
      full_name: "Daniyal Khoso",
      email: "daniyal.khoso@alumni.iba.edu.pk",
      phone: "+971-52-9130442",
      gender: "Male",
      date_of_birth: "2003-03-25",
      student_id: "021-21-0041",
      degree: "BS Computer Science",
      department: "Computer Science",
      graduation_year: 2025,
      current_job: "Platform DevOps Engineer",
      company: "Dubizzle Labs",
      city: "Dubai",
      country: "UAE",
      address: "Al Barsha, Dubai",
      bio: "Automating CI/CD pipelines and observability stacks across multi-region deployments.",
      password: DEMO_PASSWORD_HASH,
      is_demo: true,
      created_at: daysAgo(1),
    },
  ];
}

function createInitialMockMessages() {
  return [
    {
      id: 1,
      room_key: "channel:general",
      sender_id: 2,
      sender_name: "Bilal Memon",
      body: "Welcome everyone to the updated AlumniConnect workspace. Feel free to drop your current city and role so new grads can find you.",
      created_at: minutesAgo(320),
    },
    {
      id: 2,
      room_key: "channel:general",
      sender_id: 1,
      sender_name: "Ayesha Siddiqui",
      body: "Checking in from Karachi! Batch 2020 CS — always happy to chat with anyone preparing for backend engineering interviews.",
      created_at: minutesAgo(285),
    },
    {
      id: 3,
      room_key: "channel:general",
      sender_id: 5,
      sender_name: "Zainab Bhutto",
      body: "Greetings from Sukkur! We are hosting an embedded & IoT showcase on campus next Friday if any local alumni want to drop by.",
      created_at: minutesAgo(140),
    },
    {
      id: 4,
      room_key: "channel:general",
      sender_id: 8,
      sender_name: "Maham Soomro",
      body: "Excited to join the network! Currently working in Lahore on NLP research.",
      created_at: minutesAgo(55),
    },
    {
      id: 5,
      room_key: "channel:careers",
      sender_id: 1,
      sender_name: "Ayesha Siddiqui",
      body: "Systems Limited has two mid-level Node.js / TypeScript roles open in Karachi & Lahore. Message me directly with your CV if you want a referral.",
      created_at: minutesAgo(240),
    },
    {
      id: 6,
      room_key: "channel:careers",
      sender_id: 3,
      sender_name: "Sana Qureshi",
      body: "Afiniti Islamabad is also hiring junior data analysts and ML engineers for the winter cohort.",
      created_at: minutesAgo(180),
    },
    {
      id: 7,
      room_key: "channel:engineering",
      sender_id: 4,
      sender_name: "Hamza Shaikh",
      body: "Anyone here running multi-tenant Postgres on Cloud Run or Kubernetes? Curious how you handle connection pooling.",
      created_at: minutesAgo(210),
    },
    {
      id: 8,
      room_key: "channel:engineering",
      sender_id: 10,
      sender_name: "Daniyal Khoso",
      body: "We moved to PgBouncer sidecars per service pod last quarter and cut connection spikes by 70%.",
      created_at: minutesAgo(170),
    },
    {
      id: 9,
      room_key: "channel:chapters",
      sender_id: 2,
      sender_name: "Bilal Memon",
      body: "Dubai chapter dinner is planned for the 18th near Dubai Internet City. Ping me if you recently relocated to the UAE.",
      created_at: minutesAgo(195),
    },
    {
      id: 10,
      room_key: "dm:1:2",
      sender_id: 2,
      sender_name: "Bilal Memon",
      body: "Hey Ayesha! Are you mentoring any final-year CS students this semester?",
      created_at: minutesAgo(125),
    },
    {
      id: 11,
      room_key: "dm:1:2",
      sender_id: 1,
      sender_name: "Ayesha Siddiqui",
      body: "Yes! Mentoring two capstone teams working on distributed billing APIs. Let me know if Careem has any summer internships coming up.",
      created_at: minutesAgo(95),
    },
    {
      id: 12,
      room_key: "dm:1:3",
      sender_id: 3,
      sender_name: "Sana Qureshi",
      body: "Hi Ayesha, sharing the Islamabad chapter speaker list with you later today.",
      created_at: minutesAgo(62),
    },
  ];
}

const mockAlumni = createInitialMockAlumni();
const mockMessages = createInitialMockMessages();
const mockInquiries = [
  {
    id: 1,
    user_id: 1,
    full_name: "Ayesha Siddiqui",
    email: "ayesha.siddiqui@alumni.iba.edu.pk",
    phone: "0300-8241910",
    topic: "Chapter & Events",
    subject: "Karachi Chapter Winter Networking Meetup",
    message: "Requesting alumni office support to share the Karachi chapter meetup invitation with Batch 2018-2024 graduates.",
    status: "Received",
    created_at: daysAgo(2),
  },
  {
    id: 2,
    user_id: 2,
    full_name: "Bilal Memon",
    email: "bilal.memon@alumni.iba.edu.pk",
    phone: "+971-50-4821904",
    topic: "Alumni Verification & Transcripts",
    subject: "Alumni Card Renewal for UAE Chapter",
    message: "Please confirm the updated timeline for digital alumni verification letters for graduates based in Dubai.",
    status: "Received",
    created_at: daysAgo(1),
  },
];
let nextAlumniId = mockAlumni.length + 1;
let nextMessageId = mockMessages.length + 1;
let nextInquiryId = mockInquiries.length + 1;

function dmRoomKey(userIdA, userIdB) {
  const a = Number(userIdA);
  const b = Number(userIdB);
  return a < b ? `dm:${a}:${b}` : `dm:${b}:${a}`;
}

function isValidChannel(roomKey) {
  return CHANNELS.some((c) => c.key === roomKey);
}

function matchesLike(value, pattern) {
  if (value === null || value === undefined) return false;
  const term = String(pattern).replace(/^%|%$/g, "").toLowerCase();
  return String(value).toLowerCase().includes(term);
}

async function mockQuery(sql, params = []) {
  const normalized = sql.replace(/\s+/g, " ").trim();

  if (/^INSERT INTO alumni/i.test(normalized)) {
    const [
      full_name,
      email,
      phone,
      gender,
      date_of_birth,
      student_id,
      degree,
      department,
      graduation_year,
      current_job,
      company,
      city,
      country,
      address,
      bio,
      password,
    ] = params;

    const record = {
      id: nextAlumniId++,
      full_name,
      email,
      phone,
      gender,
      date_of_birth,
      student_id,
      degree,
      department,
      graduation_year,
      current_job,
      company,
      city,
      country,
      address,
      bio: bio || "",
      password,
      is_demo: false,
      created_at: new Date(),
    };
    mockAlumni.push(record);
    return [{ insertId: record.id }, []];
  }

  if (/^UPDATE alumni SET/i.test(normalized)) {
    const [phone, current_job, company, city, country, address, bio, id] = params;
    const person = mockAlumni.find((a) => a.id === Number(id));
    if (person) {
      person.phone = phone;
      person.current_job = current_job;
      person.company = company;
      person.city = city;
      person.country = country;
      person.address = address;
      person.bio = bio;
    }
    return [{ affectedRows: person ? 1 : 0 }, []];
  }

  if (/COUNT\(\*\)\s+AS\s+total/i.test(normalized)) {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const depts = new Set(mockAlumni.map((a) => a.department).filter(Boolean));
    const cities = new Set(mockAlumni.map((a) => a.city).filter(Boolean));
    const recent = mockAlumni.filter(
      (a) => new Date(a.created_at).getTime() >= sevenDaysAgo
    ).length;

    return [
      [
        {
          total: mockAlumni.length,
          depts: depts.size,
          cities: cities.size,
          recent,
        },
      ],
      [],
    ];
  }

  if (/WHERE email = \?/i.test(normalized)) {
    const email = String(params[0] || "").toLowerCase();
    const rows = mockAlumni.filter((a) => a.email.toLowerCase() === email);
    return [rows, []];
  }

  if (/WHERE id = \?/i.test(normalized)) {
    const id = Number(params[0]);
    const rows = mockAlumni.filter((a) => a.id === id);
    return [rows, []];
  }

  if (/WHERE full_name LIKE \?/i.test(normalized)) {
    const pattern = params[0] || "";
    const rows = mockAlumni
      .filter(
        (a) =>
          matchesLike(a.full_name, pattern) ||
          matchesLike(a.department, pattern) ||
          matchesLike(a.graduation_year, pattern) ||
          matchesLike(a.company, pattern) ||
          matchesLike(a.city, pattern) ||
          matchesLike(a.current_job, pattern) ||
          matchesLike(a.student_id, pattern)
      )
      .sort((a, b) => b.id - a.id);
    return [rows, []];
  }

  if (/WHERE email LIKE \?/i.test(normalized)) {
    const pattern = params[0] || "";
    const rows = mockAlumni
      .filter((a) => matchesLike(a.email, pattern))
      .sort((a, b) => a.id - b.id);
    return [rows, []];
  }

  if (/ORDER BY id ASC LIMIT 4/i.test(normalized)) {
    const rows = [...mockAlumni].sort((a, b) => a.id - b.id).slice(0, 4);
    return [rows, []];
  }

  if (/ORDER BY id ASC LIMIT 1/i.test(normalized)) {
    const rows = [...mockAlumni].sort((a, b) => a.id - b.id).slice(0, 1);
    return [rows, []];
  }

  if (/ORDER BY id DESC LIMIT 5/i.test(normalized)) {
    const rows = [...mockAlumni].sort((a, b) => b.id - a.id).slice(0, 5);
    return [rows, []];
  }

  if (/ORDER BY id DESC LIMIT 1/i.test(normalized)) {
    const rows = [...mockAlumni].sort((a, b) => b.id - a.id).slice(0, 1);
    return [rows, []];
  }

  if (/FROM alumni/i.test(normalized)) {
    const rows = /ORDER BY id ASC/i.test(normalized)
      ? [...mockAlumni].sort((a, b) => a.id - b.id)
      : [...mockAlumni].sort((a, b) => b.id - a.id);
    return [rows, []];
  }

  return [[], []];
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "root",
  database: process.env.DB_NAME || "alumni_system",
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: 1500,
});

const FALLBACK_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "ETIMEDOUT",
  "ECONNRESET",
  "PROTOCOL_CONNECTION_LOST",
  "ER_ACCESS_DENIED_ERROR",
  "ER_BAD_DB_ERROR",
  "ER_NO_SUCH_TABLE",
]);

let useMock = false;
let mysqlSeedChecked = false;

async function ensureMysqlSeeded() {
  if (useMock || mysqlSeedChecked) return;
  mysqlSeedChecked = true;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        room_key VARCHAR(100) NOT NULL,
        sender_id INT NOT NULL,
        sender_name VARCHAR(100) NOT NULL,
        body TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_room_created (room_key, created_at)
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS contact_inquiries (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        full_name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL,
        phone VARCHAR(30),
        topic VARCHAR(80) NOT NULL,
        subject VARCHAR(150) NOT NULL,
        message TEXT NOT NULL,
        status VARCHAR(30) DEFAULT 'Received',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const [[{ cnt }]] = await pool.query("SELECT COUNT(*) AS cnt FROM alumni");
    if (cnt === 0) {
      for (const a of mockAlumni) {
        await pool.query(
          `INSERT INTO alumni (full_name, email, phone, gender, date_of_birth, student_id, degree,
            department, graduation_year, current_job, company, city, country, address, bio, password)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            a.full_name,
            a.email,
            a.phone,
            a.gender,
            a.date_of_birth,
            a.student_id,
            a.degree,
            a.department,
            a.graduation_year,
            a.current_job,
            a.company,
            a.city,
            a.country,
            a.address,
            a.bio,
            a.password,
          ]
        );
      }
      for (const m of mockMessages) {
        await pool.query(
          `INSERT INTO chat_messages (room_key, sender_id, sender_name, body, created_at)
           VALUES (?, ?, ?, ?, ?)`,
          [m.room_key, m.sender_id, m.sender_name, m.body, m.created_at]
        );
      }
    }
  } catch (err) {
    if (FALLBACK_CODES.has(err.code) || !err.code) {
      useMock = true;
      console.warn("MySQL unavailable — using pre-seeded in-memory store:", err.message || err.code);
    }
  }
}

async function query(sql, params) {
  if (useMock) {
    return mockQuery(sql, params);
  }
  try {
    await ensureMysqlSeeded();
    if (useMock) return mockQuery(sql, params);
    return await pool.query(sql, params);
  } catch (err) {
    if (FALLBACK_CODES.has(err.code) || !err.code) {
      useMock = true;
      console.warn("MySQL unavailable — falling back to in-memory store:", err.message || err.code);
      return mockQuery(sql, params);
    }
    throw err;
  }
}

async function getDashboardData() {
  const [[s]] = await query(
    `SELECT COUNT(*) AS total, COUNT(DISTINCT department) AS depts,
            COUNT(DISTINCT city) AS cities,
            COALESCE(SUM(created_at >= NOW() - INTERVAL 7 DAY), 0) AS recent
     FROM alumni`
  );
  const [latest] = await query(
    "SELECT id, full_name, graduation_year, department, current_job, company, city FROM alumni ORDER BY id DESC LIMIT 5"
  );
  const [all] = await query("SELECT department, graduation_year, city FROM alumni");

  const deptCounts = new Map();
  for (const row of all) {
    if (!row.department) continue;
    deptCounts.set(row.department, (deptCounts.get(row.department) || 0) + 1);
  }
  const departments = Array.from(deptCounts.entries())
    .map(([name, count]) => ({
      name,
      count,
      percent: all.length ? Math.round((count / all.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return { s, latest, departments };
}

async function getDirectory({ q = "", department = "", year = "" } = {}) {
  const [allRows] = await query("SELECT * FROM alumni ORDER BY id DESC");
  const deptSet = new Set();
  const yearSet = new Set();
  for (const r of allRows) {
    if (r.department) deptSet.add(r.department);
    if (r.graduation_year) yearSet.add(String(r.graduation_year));
  }

  const term = q.trim().toLowerCase();
  const filtered = allRows.filter((a) => {
    if (department && a.department !== department) return false;
    if (year && String(a.graduation_year) !== String(year)) return false;
    if (term) {
      const haystack = [
        a.full_name,
        a.department,
        a.degree,
        a.graduation_year,
        a.company,
        a.current_job,
        a.city,
        a.country,
        a.student_id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });

  return {
    rows: filtered,
    departments: Array.from(deptSet).sort(),
    years: Array.from(yearSet).sort((a, b) => Number(b) - Number(a)),
  };
}

async function getDemoHighlights() {
  const [rows] = await query(
    "SELECT id, full_name, email, current_job, company, department, graduation_year, city FROM alumni ORDER BY id ASC LIMIT 4"
  );
  return rows;
}

async function getDemoAccounts() {
  const [rows] = await query(
    "SELECT id, full_name, email, current_job, company, department, graduation_year, city FROM alumni WHERE email LIKE ? ORDER BY id ASC",
    ["%@alumni.iba.edu.pk"]
  );
  return rows.slice(0, 10);
}

async function getDefaultDemoUser() {
  const [rows] = await query(
    "SELECT id, full_name, email, department, graduation_year FROM alumni ORDER BY id ASC LIMIT 1"
  );
  return rows[0] || null;
}

async function getChatMessages(roomKey, limit = 100) {
  if (!useMock) {
    try {
      await ensureMysqlSeeded();
      if (!useMock) {
        const [rows] = await pool.query(
          "SELECT id, room_key, sender_id, sender_name, body, created_at FROM chat_messages WHERE room_key = ? ORDER BY id DESC LIMIT ?",
          [roomKey, limit]
        );
        return rows.reverse().map((r) => ({
          id: r.id,
          room_key: r.room_key,
          sender_id: r.sender_id,
          sender_name: r.sender_name,
          body: r.body,
          created_at: new Date(r.created_at).toISOString(),
        }));
      }
    } catch (err) {
      if (FALLBACK_CODES.has(err.code) || !err.code) {
        useMock = true;
      } else {
        throw err;
      }
    }
  }

  return mockMessages
    .filter((m) => m.room_key === roomKey)
    .slice(-limit)
    .map((m) => ({
      id: m.id,
      room_key: m.room_key,
      sender_id: m.sender_id,
      sender_name: m.sender_name,
      body: m.body,
      created_at: new Date(m.created_at).toISOString(),
    }));
}

async function addChatMessage({ roomKey, senderId, senderName, body }) {
  const createdAt = new Date();
  if (!useMock) {
    try {
      await ensureMysqlSeeded();
      if (!useMock) {
        const [result] = await pool.query(
          "INSERT INTO chat_messages (room_key, sender_id, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?)",
          [roomKey, senderId, senderName, body, createdAt]
        );
        return {
          id: result.insertId,
          room_key: roomKey,
          sender_id: senderId,
          sender_name: senderName,
          body,
          created_at: createdAt.toISOString(),
        };
      }
    } catch (err) {
      if (FALLBACK_CODES.has(err.code) || !err.code) {
        useMock = true;
      } else {
        throw err;
      }
    }
  }

  const msg = {
    id: nextMessageId++,
    room_key: roomKey,
    sender_id: Number(senderId),
    sender_name: senderName,
    body,
    created_at: createdAt,
  };
  mockMessages.push(msg);
  return {
    id: msg.id,
    room_key: msg.room_key,
    sender_id: msg.sender_id,
    sender_name: msg.sender_name,
    body: msg.body,
    created_at: msg.created_at.toISOString(),
  };
}

async function getRoomSummariesForUser(userId) {
  const uid = Number(userId);
  let allMsgs = mockMessages;

  if (!useMock) {
    try {
      await ensureMysqlSeeded();
      if (!useMock) {
        const [rows] = await pool.query(
          "SELECT id, room_key, sender_id, sender_name, body, created_at FROM chat_messages ORDER BY id ASC"
        );
        allMsgs = rows;
      }
    } catch (err) {
      if (FALLBACK_CODES.has(err.code) || !err.code) {
        useMock = true;
      }
    }
  }

  const lastByRoom = new Map();
  for (const m of allMsgs) {
    if (m.room_key.startsWith("dm:")) {
      const parts = m.room_key.split(":");
      const a = Number(parts[1]);
      const b = Number(parts[2]);
      if (a !== uid && b !== uid) continue;
    }
    lastByRoom.set(m.room_key, {
      body: m.body,
      sender_name: m.sender_name,
      created_at: new Date(m.created_at).toISOString(),
    });
  }
  return Object.fromEntries(lastByRoom.entries());
}

async function getContactInquiries(userId = null) {
  if (!useMock) {
    try {
      await ensureMysqlSeeded();
      if (!useMock) {
        const [rows] = userId
          ? await pool.query(
              "SELECT * FROM contact_inquiries WHERE user_id = ? OR user_id IS NULL ORDER BY id DESC LIMIT 20",
              [Number(userId)]
            )
          : await pool.query("SELECT * FROM contact_inquiries ORDER BY id DESC LIMIT 10");
        return rows.map((r) => ({
          ...r,
          created_at: new Date(r.created_at).toISOString(),
        }));
      }
    } catch (err) {
      if (FALLBACK_CODES.has(err.code) || !err.code) {
        useMock = true;
      } else {
        throw err;
      }
    }
  }

  const list = userId
    ? mockInquiries.filter((i) => Number(i.user_id) === Number(userId))
    : mockInquiries;
  return [...list]
    .sort((a, b) => b.id - a.id)
    .slice(0, 15)
    .map((i) => ({
      ...i,
      created_at: new Date(i.created_at).toISOString(),
    }));
}

async function addContactInquiry({ userId, full_name, email, phone, topic, subject, message }) {
  const createdAt = new Date();
  if (!useMock) {
    try {
      await ensureMysqlSeeded();
      if (!useMock) {
        const [result] = await pool.query(
          `INSERT INTO contact_inquiries (user_id, full_name, email, phone, topic, subject, message, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'Received', ?)`,
          [userId || null, full_name, email, phone || "", topic, subject, message, createdAt]
        );
        return {
          id: result.insertId,
          user_id: userId || null,
          full_name,
          email,
          phone: phone || "",
          topic,
          subject,
          message,
          status: "Received",
          created_at: createdAt.toISOString(),
        };
      }
    } catch (err) {
      if (FALLBACK_CODES.has(err.code) || !err.code) {
        useMock = true;
      } else {
        throw err;
      }
    }
  }

  const record = {
    id: nextInquiryId++,
    user_id: userId ? Number(userId) : null,
    full_name,
    email,
    phone: phone || "",
    topic,
    subject,
    message,
    status: "Received",
    created_at: createdAt,
  };
  mockInquiries.push(record);
  return {
    ...record,
    created_at: record.created_at.toISOString(),
  };
}

module.exports = {
  CHANNELS,
  dmRoomKey,
  isValidChannel,
  query,
  getDashboardData,
  getDirectory,
  getDemoHighlights,
  getDemoAccounts,
  getDefaultDemoUser,
  getChatMessages,
  addChatMessage,
  getRoomSummariesForUser,
  getContactInquiries,
  addContactInquiry,
};
