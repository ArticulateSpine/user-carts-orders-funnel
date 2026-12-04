import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import sql from "mssql";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const QUERY_FILE = "customers-last-cart-and-order-query.sql";
const QUERY_CANDIDATES = [
  path.join(__dirname, QUERY_FILE),
  path.join(process.cwd(), QUERY_FILE),
];

async function readQuery() {
  let lastError;

  for (const candidate of QUERY_CANDIDATES) {
    try {
      return await readFile(candidate, "utf8");
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
}
const INACTIVITY_THRESHOLDS = [3, 5, 7, 10, 15, 30];

function getDbConfig() {
  return {
    server: process.env.DB_SERVER || "jeyan-db-mssqlweb2019-report-kskt.cfi8gxxucpkl.ap-south-1.rds.amazonaws.com",
    port: Number(process.env.DB_PORT) || 58492,
    user: process.env.DB_USER || "report_user",
    password: process.env.DB_PASSWORD || "KSKTReport26",
    database: process.env.DB_NAME || "o2vend-application-report",
    options: {
      encrypt: true,
      trustServerCertificate: true,
    },
    requestTimeout: 120000,
    connectionTimeout: 30000,
  };
}

function formatDate(value) {
  if (value == null || value === "") {
    return null;
  }

  if (value instanceof Date) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, "0");
    const day = String(value.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  return String(value).slice(0, 10);
}

function daysSince(dateStr) {
  if (!dateStr) {
    return Number.POSITIVE_INFINITY;
  }

  const then = Date.parse(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(then)) {
    return Number.POSITIVE_INFINITY;
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.floor((todayUtc - then) / 86_400_000);
}

function countInactiveUsers(users, field) {
  const counts = {};

  for (const threshold of INACTIVITY_THRESHOLDS) {
    counts[`${threshold}days`] = users.filter(
      (user) => daysSince(user[field]) >= threshold
    ).length;
  }

  return counts;
}

function toId(value) {
  const numericId = Number(value);
  return Number.isSafeInteger(numericId) ? numericId : value;
}

function mapUser(row) {
  return {
    id: toId(row.Id),
    name: row.FullName,
    email: row.Email,
    phone: row.PhoneNumber,
    createdOn: formatDate(row.UserJoiningDate),
    lastCartCreatedOn: formatDate(row.MostRecentCartCreatedDate),
    lastOrderPlacedOn: formatDate(row.LastOrderDate),
  };
}

const app = express();
let poolPromise;

function getPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(getDbConfig())
      .connect()
      .catch((error) => {
        poolPromise = undefined;
        throw error;
      });
  }

  return poolPromise;
}

app.get("/", async (_req, res) => {
  try {
    const query = await readQuery();
    const pool = await getPool();
    const result = await pool.request().query(query);
    const users = result.recordset.map(mapUser);

    res.json({
      status: "success",
      message: "Data fetched successfully",
      summaryData: {
        noCartCreatedUsers: countInactiveUsers(users, "lastCartCreatedOn"),
        noOrderPlacedUsers: countInactiveUsers(users, "lastOrderPlacedOn"),
      },
      rawData: { users },
      error: null,
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch data",
      summaryData: null,
      rawData: null,
      error: error.message,
    });
  }
});

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`Listening on http://localhost:${port}/`);
  });
}

export default app;
