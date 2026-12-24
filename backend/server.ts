import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";
import { googleSearch } from "./google.ts";
import bodleianSearch from "./bodleian.ts";
import { openAlexSearch } from "./openalex.ts";
import { makeKey, cached } from "./cache.ts";
import { disciplines } from "./disciplines.ts";
import {
  changePassword,
  deleteAccount,
  getCurrentUser,
  requireAuth,
  signIn,
  signOut,
  signUp,
  updateProfile,
} from "./user.ts";
import { connectDb, closeDb } from "./db.ts";
import type { Result, SearchForm } from "./types.ts";

dotenv.config();

const app = express();

app.set("trust proxy", 1);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Wait a few minutes and try again." },
  skipSuccessfulRequests: true,
});

const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many searches. Wait a minute and try again." },
  skipFailedRequests: true,
});

app.use(
  cors({
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(",").map((o) => o.trim())
      : true,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

let day = new Date().toDateString();
let used = 0;
const DAILY_CAP = Number(process.env.SERPAPI_DAILY_CAP ?? 30);

function spendSerpCall() {
  const today = new Date().toDateString();
  if (today !== day) {
    day = today;
    used = 0;
  }
  if (used >= DAILY_CAP)
    throw new Error("Google Scholar daily search limit reached");
  used++;
}

type Adapter = (form: SearchForm) => Promise<Result[]>;

const adapters: Record<string, Adapter> = {
  "Google Scholar": (form) => {
    spendSerpCall();
    return googleSearch(form);
  },
  "Bodleian Library": bodleianSearch,
  OpenAlex: openAlexSearch,
};

function queryString(value: unknown, fallback = ""): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" ? raw : fallback;
}

function queryInt(value: unknown): number | null {
  const raw = queryString(value).trim();
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : null;
}

function parseSearchForm(query: Record<string, unknown>): SearchForm {
  const source = queryString(query.source, "All");
  return {
    searchStr: queryString(query.searchStr),
    eraObject: {
      yearStart: queryInt(query.yearStart),
      yearEnd: queryInt(query.yearEnd),
    },
    arOnly: ["true", "1"].includes(queryString(query.arOnly).toLowerCase()),
    discipline: queryString(query.discipline, "All") || "All",
    source: (Object.hasOwn(adapters, source)
      ? source
      : "All") as SearchForm["source"],
    page: Math.max(1, queryInt(query.page) ?? 1),
  };
}

app.get("/", (_req, res) =>
  res.json({ name: "Refera API", ok: true, health: "/health" }),
);
app.get("/disciplines", (_req, res) => {
  const names = Object.keys(disciplines).sort((a, b) =>
    a.localeCompare(b, "en", { sensitivity: "base" }),
  );
  res.json(["All", ...names]);
});
app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/search", searchLimiter, async (req, res) => {
  const form = parseSearchForm(req.query as Record<string, unknown>);

  if (!form.searchStr?.trim()) {
    return res.status(400).json({ error: "searchStr is required" });
  }

  const selected =
    adapters[form.source] ? [form.source] : Object.keys(adapters);

  const settled = await Promise.allSettled(
    selected.map((name) =>
      cached(makeKey(name, form), () => adapters[name](form)),
    ),
  );

  const results = settled
    .filter((r) => r.status === "fulfilled")
    .flatMap((r) => r.value);

  const errors = settled.flatMap((r, i) =>
    r.status === "rejected"
      ? [
          {
            source: selected[i],
            message:
              r.reason instanceof Error ? r.reason.message : String(r.reason),
          },
        ]
      : [],
  );

  if (results.length === 0 && errors.length > 0) {
    return res
      .status(502)
      .json(
        errors.length === 1
          ? { error: `${errors[0].message}`, errors }
          : { error: "All sources failed", errors },
      );
  }

  res.json({ results, errors });
});

app.post("/auth/signup", authLimiter, signUp);
app.post("/auth/signin", authLimiter, signIn);
app.post("/auth/signout", signOut);
app.get("/auth/me", requireAuth, getCurrentUser);
app.post("/auth/change-password", requireAuth, authLimiter, changePassword);

app.patch("/user/profile", requireAuth, updateProfile);
app.delete("/user/account", requireAuth, deleteAccount);

const PORT = Number(process.env.PORT) || 4000;

async function start() {
  await connectDb();
  app.listen(PORT, () => console.log(`API running on ${PORT}`));
}

start().catch((err) => {
  console.error("Failed to start:", err);
  process.exit(1);
});

async function shutdown(signal: string) {
  console.log(`${signal} received, closing database connection`);
  await closeDb();
  process.exit(0);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
