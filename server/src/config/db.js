const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

function buildDbConfig() {
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    const useSsl =
      url.searchParams.get("sslaccept") === "strict" ||
      url.searchParams.get("ssl") === "true" ||
      url.hostname.includes("tidbcloud.com");

    return {
      host: url.hostname === "localhost" ? "127.0.0.1" : url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: url.pathname.replace(/^\//, ""),
      connectionLimit: 10,
      connectTimeout: 10000,
      allowPublicKeyRetrieval: true,
      ...(useSsl ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : {}),
    };
  }

  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 10,
    connectTimeout: 10000,
    allowPublicKeyRetrieval: true,
    ...(process.env.DB_SSL === "true"
      ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } }
      : {}),
  };
}

const adapter = new PrismaMariaDb(buildDbConfig());
const prisma = new PrismaClient({ adapter });

module.exports = prisma;