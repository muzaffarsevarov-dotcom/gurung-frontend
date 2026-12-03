/**
 * localStorage-persisted mock database, used when NEXT_PUBLIC_USE_MOCK_API=true.
 *
 * Seeded with realistic data on first load and saved after every request, so
 * signups, profile edits, posts, applications, chat messages, reports, blocks
 * and admin actions all survive page reloads.
 */

import type {
  ApplicationStatus,
  PostCategory,
  PostFormat,
  PostVisibility,
  ReportAction,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  UserRole,
  UserStatus,
} from "@/types";
import { DEMO_ACCOUNTS } from "./demo-accounts";

export { DEMO_ACCOUNTS };

/* ------------------------------------------------------------------ */
/* Record types (what is stored, not what the API returns)             */
/* ------------------------------------------------------------------ */

export interface UserRecord {
  id: string;
  email: string;
  password: string;
  username: string;
  fullName: string;
  headline: string;
  bio: string;
  skills: string[];
  location: string;
  telegram: string;
  avatarUrl: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface PostRecord {
  id: string;
  authorId: string;
  title: string;
  description: string;
  category: PostCategory;
  format: PostFormat;
  compensation: string;
  tags: string[];
  visibility: PostVisibility;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationRecord {
  id: string;
  postId: string;
  applicantId: string;
  pitch: string;
  portfolioUrl: string;
  telegram: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  targetUserId: string;
  reason: ReportReason;
  details: string;
  reporterId: string;
  status: ReportStatus;
  resolution: ReportAction | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface BlockRecordRow {
  blockerId: string;
  blockedId: string;
  createdAt: string;
}

export interface ThreadRecord {
  id: string;
  participantIds: [string, string];
  postId: string | null;
  createdAt: string;
  /** Last time each participant opened the thread. */
  lastReadAt: Record<string, string>;
}

export interface MessageRecord {
  id: string;
  threadId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  createdAt: string;
}

export interface MockDatabase {
  version: number;
  users: UserRecord[];
  posts: PostRecord[];
  applications: ApplicationRecord[];
  reports: ReportRecord[];
  blocks: BlockRecordRow[];
  threads: ThreadRecord[];
  messages: MessageRecord[];
  sessions: SessionRecord[];
}

const STORAGE_KEY = "gurung.mock-db";
const DB_VERSION = 2;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function createId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replaceAll("-", "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${random}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

/* ------------------------------------------------------------------ */
/* Seed data                                                           */
/* ------------------------------------------------------------------ */

interface SeedUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  password?: string;
  headline: string;
  bio: string;
  skills: string[];
  location: string;
  telegram?: string;
  role?: UserRole;
  status?: UserStatus;
  joinedDaysAgo: number;
}

const SEED_USERS: SeedUser[] = [
  {
    id: "u_demo",
    username: "demo",
    fullName: "Demo User",
    email: DEMO_ACCOUNTS.user.email,
    password: DEMO_ACCOUNTS.user.password,
    headline: "Frontend Developer",
    bio: "React and TypeScript developer looking for side projects and good people to build with.",
    skills: ["React", "TypeScript", "Tailwind CSS"],
    location: "Tashkent",
    telegram: "@demo_user",
    joinedDaysAgo: 40,
  },
  {
    id: "u_admin",
    username: "gurung_admin",
    fullName: "Gurung Admin",
    email: DEMO_ACCOUNTS.admin.email,
    password: DEMO_ACCOUNTS.admin.password,
    headline: "Community Moderator",
    bio: "Keeping Gurung safe, friendly and useful for everyone.",
    skills: ["Moderation", "Community"],
    location: "Tashkent",
    telegram: "@gurung_support",
    role: "admin",
    joinedDaysAgo: 120,
  },
  {
    id: "u_aziza",
    username: "aziza.k",
    fullName: "Aziza Karimova",
    email: "aziza@example.uz",
    headline: "Product Manager",
    bio: "PM at a fintech startup. I mentor junior PMs and love shipping small things fast.",
    skills: ["Product", "Roadmaps", "User research"],
    location: "Tashkent",
    telegram: "@aziza_pm",
    joinedDaysAgo: 90,
  },
  {
    id: "u_bekzod",
    username: "bekzod",
    fullName: "Bekzod Tursunov",
    email: "bekzod@example.uz",
    headline: "Backend Engineer",
    bio: "Go, PostgreSQL and distributed systems. Building a delivery-tracking SaaS on weekends.",
    skills: ["Go", "PostgreSQL", "Docker"],
    location: "Samarkand",
    telegram: "@bekzod_dev",
    joinedDaysAgo: 75,
  },
  {
    id: "u_dilnoza",
    username: "dilnoza.design",
    fullName: "Dilnoza Rashidova",
    email: "dilnoza@example.uz",
    headline: "UI/UX Designer",
    bio: "Brand and product designer. I run a monthly design meetup in Tashkent.",
    skills: ["Figma", "Design systems", "Branding"],
    location: "Tashkent",
    telegram: "@dilnoza_design",
    joinedDaysAgo: 60,
  },
  {
    id: "u_sardor",
    username: "sardor",
    fullName: "Sardor Aliyev",
    email: "sardor@example.uz",
    headline: "Startup Founder",
    bio: "Founder of a logistics startup. Always looking for reliable people for short tasks.",
    skills: ["Operations", "Sales", "Logistics"],
    location: "Bukhara",
    joinedDaysAgo: 55,
  },
  {
    id: "u_malika",
    username: "malika.y",
    fullName: "Malika Yusupova",
    email: "malika@example.uz",
    headline: "Education Program Lead",
    bio: "I organise youth education events and coding clubs across Uzbekistan.",
    skills: ["Education", "Event planning", "English"],
    location: "Namangan",
    telegram: "@malika_y",
    joinedDaysAgo: 50,
  },
  {
    id: "u_javohir",
    username: "javohir",
    fullName: "Javohir Nematov",
    email: "javohir@example.uz",
    headline: "Mobile Developer",
    bio: "Flutter and Kotlin. Open-source contributor, happy to mentor beginners.",
    skills: ["Flutter", "Kotlin", "Firebase"],
    location: "Tashkent",
    telegram: "@javohir_n",
    joinedDaysAgo: 35,
  },
  {
    id: "u_nodira",
    username: "nodira",
    fullName: "Nodira Ergasheva",
    email: "nodira@example.uz",
    headline: "Marketing Lead",
    bio: "SMM, content and performance marketing for local brands.",
    skills: ["SMM", "Content", "Analytics"],
    location: "Tashkent",
    telegram: "@nodira_mkt",
    joinedDaysAgo: 30,
  },
  {
    id: "u_otabek",
    username: "otabek.data",
    fullName: "Otabek Saidov",
    email: "otabek@example.uz",
    headline: "Data Analyst",
    bio: "Python, SQL and dashboards. Running an SQL study group.",
    skills: ["Python", "SQL", "Power BI"],
    location: "Fergana",
    telegram: "@otabek_data",
    joinedDaysAgo: 20,
  },
  {
    id: "u_spam",
    username: "quick_money",
    fullName: "Quick Money Pro",
    email: "quickmoney@example.com",
    headline: "Earn from home",
    bio: "Earn $500 a day from home!!! DM me now.",
    skills: [],
    location: "",
    joinedDaysAgo: 3,
  },
  {
    id: "u_timur",
    username: "timur.r",
    fullName: "Timur Rakhimov",
    email: "timur@example.uz",
    headline: "Photographer",
    bio: "Event photography and short video.",
    skills: ["Photography", "Video editing"],
    location: "Tashkent",
    status: "suspended",
    joinedDaysAgo: 15,
  },
];

interface SeedPost {
  id: string;
  authorId: string;
  title: string;
  description: string;
  category: PostCategory;
  format: PostFormat;
  compensation: string;
  tags: string[];
  hoursAgo: number;
  visibility?: PostVisibility;
}

const SEED_POSTS: SeedPost[] = [
  {
    id: "p_001",
    authorId: "u_bekzod",
    title: "Looking for a frontend co-founder for a delivery tracking SaaS",
    description:
      "I have a working MVP (Go backend, PostgreSQL) that tracks deliveries for regional couriers. Three pilot customers already use it.\n\nI am looking for a product-minded frontend developer who can own the web dashboard and join customer calls. Equity split is open for discussion.",
    category: "collaboration",
    format: "remote",
    compensation: "Equity, to be discussed",
    tags: ["Startup", "SaaS", "React"],
    hoursAgo: 3,
  },
  {
    id: "p_002",
    authorId: "u_aziza",
    title: "Mentorship: 6 weeks of product management basics",
    description:
      "I will mentor 3 aspiring product managers for 6 weeks: one 1-hour call per week plus async feedback on your assignments (user interviews, PRD, prioritisation).\n\nTell me about your background and what you want to learn.",
    category: "mentorship",
    format: "hybrid",
    compensation: "Free",
    tags: ["Product", "Career", "Mentoring"],
    hoursAgo: 6,
  },
  {
    id: "p_003",
    authorId: "u_dilnoza",
    title: "Design Meetup #14: design systems in practice",
    description:
      "Monthly design meetup. Two short talks on building and maintaining a design system, then open networking. Bring your portfolio if you want feedback.\n\nFree entry, registration required. Venue: IT Park, Tashkent.",
    category: "event",
    format: "tashkent",
    compensation: "Free entry",
    tags: ["Design", "Meetup", "Figma"],
    hoursAgo: 10,
  },
  {
    id: "p_004",
    authorId: "u_sardor",
    title: "Logo and brand kit for a logistics company",
    description:
      "We need a clean, modern logo plus a simple brand kit: colours, fonts, business card and a truck decal. Please include 2–3 relevant portfolio pieces when you apply.\n\nDeadline: 3 weeks.",
    category: "task",
    format: "remote",
    compensation: "3 000 000 UZS fixed",
    tags: ["Branding", "Logo", "Design"],
    hoursAgo: 20,
  },
  {
    id: "p_005",
    authorId: "u_javohir",
    title: "Open-source Uzbek keyboard app",
    description:
      "Building an open-source Android keyboard with Latin and Cyrillic Uzbek layouts and smart suggestions. Kotlin contributors of any level are welcome; I review every PR and pair with beginners.",
    category: "project",
    format: "remote",
    compensation: "Open source",
    tags: ["Open source", "Kotlin", "Android"],
    hoursAgo: 26,
  },
  {
    id: "p_006",
    authorId: "u_malika",
    title: "Volunteer mentors for a teen coding club",
    description:
      "We run a weekly coding club for teenagers in Namangan and online. Looking for mentors who can host one 90-minute session a week (Scratch, Python basics, web basics).",
    category: "mentorship",
    format: "hybrid",
    compensation: "Volunteer, certificate provided",
    tags: ["Education", "Python", "Youth"],
    hoursAgo: 32,
  },
  {
    id: "p_007",
    authorId: "u_nodira",
    title: "Content plan and 20 Instagram posts for a coffee brand",
    description:
      "A local coffee brand needs a one-month content plan and 20 ready posts (design + captions in Uzbek and Russian). Brand guide and photos provided.",
    category: "task",
    format: "tashkent",
    compensation: "4 500 000 UZS",
    tags: ["SMM", "Content", "Instagram"],
    hoursAgo: 40,
  },
  {
    id: "p_008",
    authorId: "u_otabek",
    title: "SQL for analysts: 8-week study group",
    description:
      "Forming a small study group to go through SQL for analytics together. Weekly online calls and shared exercises on a real dataset. Beginners welcome.",
    category: "collaboration",
    format: "remote",
    compensation: "Free",
    tags: ["SQL", "Data", "Learning"],
    hoursAgo: 48,
  },
  {
    id: "p_009",
    authorId: "u_aziza",
    title: "Merchant dashboard redesign (Figma + React)",
    description:
      "Side project to redesign the merchant dashboard of a payments app. Looking for one designer and one React developer. Real users, real feedback, portfolio-worthy result.",
    category: "project",
    format: "hybrid",
    compensation: "2 000 000 UZS per person",
    tags: ["Product design", "React", "Fintech"],
    hoursAgo: 56,
  },
  {
    id: "p_010",
    authorId: "u_bekzod",
    title: "Workshop: build a REST API with Go in 3 hours",
    description:
      "Hands-on workshop. We will build a small REST API with Go and PostgreSQL from scratch. Laptop required. Limited to 25 people.",
    category: "event",
    format: "tashkent",
    compensation: "100 000 UZS",
    tags: ["Go", "Workshop", "Backend"],
    hoursAgo: 64,
  },
  {
    id: "p_011",
    authorId: "u_dilnoza",
    title: "Illustrations for a children's book in Uzbek",
    description:
      "Looking for an illustrator for a 24-page children's book. Warm, hand-drawn style. Paid per spread, sketches first.",
    category: "task",
    format: "remote",
    compensation: "400 000 UZS per spread",
    tags: ["Illustration", "Books", "Kids"],
    hoursAgo: 72,
  },
  {
    id: "p_012",
    authorId: "u_javohir",
    title: "Flutter mentorship for career switchers",
    description:
      "I can mentor two people switching to mobile development. We will build and publish a real Flutter app together over two months.",
    category: "mentorship",
    format: "remote",
    compensation: "Free",
    tags: ["Flutter", "Mobile", "Career"],
    hoursAgo: 90,
  },
  {
    id: "p_013",
    authorId: "u_malika",
    title: "Charity 5K run: organising team",
    description:
      "Help us organise a 5K charity run in Tashkent this spring: route planning, sponsors, registration desk and volunteers on the day.",
    category: "event",
    format: "tashkent",
    compensation: "Volunteer",
    tags: ["Charity", "Sports", "Volunteer"],
    hoursAgo: 110,
  },
  {
    id: "p_014",
    authorId: "u_sardor",
    title: "Set up CI/CD for a small team",
    description:
      "We need GitHub Actions pipelines, Docker images and a simple deploy to a VPS. Should take 2–3 days for someone experienced.",
    category: "task",
    format: "remote",
    compensation: "$400 fixed",
    tags: ["DevOps", "Docker", "CI/CD"],
    hoursAgo: 130,
  },
  {
    id: "p_015",
    authorId: "u_otabek",
    title: "Open data dashboard for air quality in Fergana",
    description:
      "Collecting public air-quality data and building an open dashboard. Need a frontend developer and someone who knows maps (Leaflet or Mapbox).",
    category: "project",
    format: "remote",
    compensation: "Open source",
    tags: ["Data", "Maps", "Open data"],
    hoursAgo: 150,
  },
  {
    id: "p_016",
    authorId: "u_demo",
    title: "Need a tester for my portfolio website",
    description:
      "I rebuilt my portfolio in Next.js. Looking for someone to click through on their phone and tell me what breaks. Happy to return the favour.",
    category: "task",
    format: "remote",
    compensation: "Coffee on me",
    tags: ["Testing", "Next.js", "Feedback"],
    hoursAgo: 170,
  },
  {
    id: "p_017",
    authorId: "u_nodira",
    title: "Marketing co-founder wanted for an EdTech idea",
    description:
      "I have a validated idea for short Uzbek-language courses for small business owners. Looking for a technical co-founder to build the MVP with me.",
    category: "collaboration",
    format: "tashkent",
    compensation: "Equity",
    tags: ["EdTech", "Startup", "Co-founder"],
    hoursAgo: 200,
  },
  {
    id: "p_018",
    authorId: "u_spam",
    title: "EARN $500 DAILY FROM HOME — NO EXPERIENCE!!!",
    description: "Just send a 200 000 UZS registration fee and start earning today. Limited spots!!! Message me now.",
    category: "task",
    format: "remote",
    compensation: "$500 / day",
    tags: ["Money", "Easy"],
    hoursAgo: 5,
  },
  {
    id: "p_019",
    authorId: "u_timur",
    title: "Free photoshoot for startup teams",
    description: "Offering free team photos for early-stage startups in exchange for portfolio use.",
    category: "collaboration",
    format: "tashkent",
    compensation: "Free",
    tags: ["Photography"],
    hoursAgo: 220,
    visibility: "hidden",
  },
];

function buildSeed(): MockDatabase {
  const users: UserRecord[] = SEED_USERS.map((seed) => ({
    id: seed.id,
    email: seed.email,
    password: seed.password ?? "password123",
    username: seed.username,
    fullName: seed.fullName,
    headline: seed.headline,
    bio: seed.bio,
    skills: seed.skills,
    location: seed.location,
    telegram: seed.telegram ?? "",
    avatarUrl: "",
    role: seed.role ?? "user",
    status: seed.status ?? "active",
    createdAt: hoursAgo(seed.joinedDaysAgo * 24),
  }));

  const posts: PostRecord[] = SEED_POSTS.map((seed) => ({
    id: seed.id,
    authorId: seed.authorId,
    title: seed.title,
    description: seed.description,
    category: seed.category,
    format: seed.format,
    compensation: seed.compensation,
    tags: seed.tags,
    visibility: seed.visibility ?? "active",
    createdAt: hoursAgo(seed.hoursAgo),
    updatedAt: hoursAgo(seed.hoursAgo),
  }));

  const applications: ApplicationRecord[] = [
    {
      id: "a_001",
      postId: "p_004",
      applicantId: "u_demo",
      pitch: "Hi Sardor! I have designed two brand kits for transport companies and can share sketches within a week.",
      portfolioUrl: "https://example.com/portfolio",
      telegram: "@demo_user",
      status: "pending",
      createdAt: hoursAgo(12),
    },
    {
      id: "a_002",
      postId: "p_008",
      applicantId: "u_demo",
      pitch: "I know SQL basics and want to get comfortable with joins and window functions.",
      portfolioUrl: "",
      telegram: "@demo_user",
      status: "accepted",
      createdAt: hoursAgo(40),
    },
    {
      id: "a_003",
      postId: "p_016",
      applicantId: "u_javohir",
      pitch: "Happy to test it on Android and iOS this weekend.",
      portfolioUrl: "",
      telegram: "@javohir_n",
      status: "pending",
      createdAt: hoursAgo(100),
    },
    {
      id: "a_004",
      postId: "p_001",
      applicantId: "u_otabek",
      pitch: "I am moving from data into frontend and have shipped two React dashboards.",
      portfolioUrl: "https://github.com/",
      telegram: "@otabek_data",
      status: "pending",
      createdAt: hoursAgo(2),
    },
    {
      id: "a_005",
      postId: "p_009",
      applicantId: "u_dilnoza",
      pitch: "I led design for two B2B dashboards and would love to take the design role.",
      portfolioUrl: "https://dribbble.com/",
      telegram: "@dilnoza_design",
      status: "accepted",
      createdAt: hoursAgo(50),
    },
    {
      id: "a_006",
      postId: "p_002",
      applicantId: "u_nodira",
      pitch: "Marketing lead moving towards product. I want to learn discovery and prioritisation.",
      portfolioUrl: "",
      telegram: "@nodira_mkt",
      status: "pending",
      createdAt: hoursAgo(4),
    },
    {
      id: "a_007",
      postId: "p_002",
      applicantId: "u_javohir",
      pitch: "Developer who wants to understand the product side better.",
      portfolioUrl: "",
      telegram: "@javohir_n",
      status: "pending",
      createdAt: hoursAgo(5),
    },
  ];

  const reports: ReportRecord[] = [
    {
      id: "r_001",
      targetType: "post",
      targetId: "p_018",
      targetLabel: "EARN $500 DAILY FROM HOME — NO EXPERIENCE!!!",
      targetUserId: "u_spam",
      reason: "fraud",
      details: "Asks for a registration fee up front. Looks like a scam.",
      reporterId: "u_aziza",
      status: "pending",
      resolution: null,
      createdAt: hoursAgo(4),
      resolvedAt: null,
    },
    {
      id: "r_002",
      targetType: "user",
      targetId: "u_spam",
      targetLabel: "Quick Money Pro",
      targetUserId: "u_spam",
      reason: "harassment",
      details: "Keeps sending me the same message in chat after I said no.",
      reporterId: "u_nodira",
      status: "pending",
      resolution: null,
      createdAt: hoursAgo(3),
      resolvedAt: null,
    },
    {
      id: "r_003",
      targetType: "post",
      targetId: "p_013",
      targetLabel: "Charity 5K run: organising team",
      targetUserId: "u_malika",
      reason: "other",
      details: "Not sure this belongs on the board.",
      reporterId: "u_sardor",
      status: "resolved",
      resolution: "dismiss",
      createdAt: hoursAgo(100),
      resolvedAt: hoursAgo(96),
    },
  ];

  const threads: ThreadRecord[] = [
    {
      id: "t_001",
      participantIds: ["u_demo", "u_sardor"],
      postId: "p_004",
      createdAt: hoursAgo(10),
      lastReadAt: { u_demo: hoursAgo(9), u_sardor: hoursAgo(8) },
    },
  ];

  const messages: MessageRecord[] = [
    {
      id: "m_001",
      threadId: "t_001",
      senderId: "u_demo",
      body: "Hi! I applied for the logo task. Do you already have a colour direction in mind?",
      createdAt: hoursAgo(9.5),
    },
    {
      id: "m_002",
      threadId: "t_001",
      senderId: "u_sardor",
      body: "Hello! Something with dark blue and orange. Can you send a first sketch by Friday?",
      createdAt: hoursAgo(8),
    },
  ];

  return {
    version: DB_VERSION,
    users,
    posts,
    applications,
    reports,
    blocks: [],
    threads,
    messages,
    sessions: [],
  };
}

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

let cache: MockDatabase | null = null;

function canPersist(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isMockDatabase(value: unknown): value is MockDatabase {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    record.version === DB_VERSION &&
    ["users", "posts", "applications", "reports", "blocks", "threads", "messages", "sessions"].every((key) =>
      Array.isArray(record[key]),
    )
  );
}

/** Returns the live database, loading it from localStorage or seeding it on first use. */
export function getDb(): MockDatabase {
  if (cache) return cache;
  if (canPersist()) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isMockDatabase(parsed)) {
          cache = parsed;
          return cache;
        }
      }
    } catch {
      // Corrupt or unavailable storage: fall through to a fresh seed.
    }
  }
  cache = buildSeed();
  saveDb();
  return cache;
}

/** Writes the database to localStorage. Called after every mock request. */
export function saveDb(): void {
  if (!cache || !canPersist()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Quota exceeded or storage disabled: keep working in memory.
  }
}

/** Restores the original seed data (handy for demos and QA). */
export function resetDb(): void {
  cache = buildSeed();
  saveDb();
}

/* Keep tabs in sync: another tab writing the DB invalidates this tab's cache. */
if (canPersist()) {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) cache = null;
  });
}
