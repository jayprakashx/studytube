require("dotenv").config();
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

const CATEGORIES = [
  { name: "Data Structures & Algorithms", slug: "dsa", description: "Arrays, trees, graphs, DP, and problem solving." },
  { name: "Java Programming", slug: "java", description: "Core Java, OOP, Collections, and backend fundamentals." },
  { name: "MERN Stack & Web Dev", slug: "mern-stack", description: "HTML, CSS, JavaScript, React, Node.js, and Express." },
  { name: "SQL & DBMS", slug: "sql-dbms", description: "Relational databases, normalization, indexing, and SQL." },
  { name: "Computer Science Core", slug: "cs-core", description: "Operating Systems, Computer Networks, and System Design." },
  { name: "AI, ML & Cloud", slug: "ai-ml-cloud", description: "Machine learning, LLMs, AWS, Docker, and DevOps." },
  { name: "Mathematics & Aptitude", slug: "math-aptitude", description: "Calculus, discrete math, probability, and placement aptitude." },
  { name: "Interview Prep", slug: "interview-prep", description: "Coding interviews, resume guidance, and communication skills." },
];

const ALLOW_KEYWORDS = [
  "tutorial", "course", "lecture", "explained", "programming", "algorithm",
  "data structures", "roadmap", "crash course", "documentation", "system design",
  "interview", "database", "sql", "react", "nodejs", "javascript", "java", "python",
];

const BLOCK_KEYWORDS = [
  "prank", "vlog", "funny", "comedy", "roast", "meme", "reaction",
  "celebrity", "gossip", "unboxing", "gameplay", "music video", "shorts", "challenge",
];

async function main() {
  console.log("Seeding StudyTube database...");

  // 1. Seed Categories (idempotent via upsert)
  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }

  // 2. Seed Filter Keywords
  for (const keyword of ALLOW_KEYWORDS) {
    await prisma.filterKeyword.upsert({
      where: { keyword_type: { keyword, type: "ALLOW" } },
      update: {},
      create: { keyword, type: "ALLOW", weight: 2 },
    });
  }

  for (const keyword of BLOCK_KEYWORDS) {
    await prisma.filterKeyword.upsert({
      where: { keyword_type: { keyword, type: "BLOCK" } },
      update: {},
      create: { keyword, type: "BLOCK", weight: 5 },
    });
  }

  // 3. Seed Admin Account (local dev defaults — change password in production!)
  const adminEmail = process.env.ADMIN_EMAIL || "admin@studytube.local";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "StudyTube Admin",
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log("Seeding completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });