import { setServers } from "node:dns";
import { MongoClient, type Collection, type Db } from "mongodb";
import { requireEnv } from "./shared.ts";
import type { UserDoc, SavedReferenceDoc, SearchHistoryDoc } from "./types.ts";

let client: MongoClient | undefined;
let db: Db | undefined;

const CONNECT_ATTEMPTS = 3;

function getDb(): Db {
  if (!db) throw new Error("Database not connected. Call connectDb() first.");
  return db;
}

/**
 * Some ISP resolvers intermittently refuse SRV lookups, which makes the
 * mongodb+srv:// URI fail with `querySrv ECONNREFUSED` even though the cluster
 * is healthy. Setting DNS_SERVERS (e.g. "1.1.1.1,8.8.8.8") points Node's
 * resolver at DNS servers that answer SRV queries reliably.
 */
function applyDnsOverride(): void {
  const servers = (process.env.DNS_SERVERS ?? "")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean);

  if (servers.length === 0) return;

  setServers(servers);
  console.log(`Using DNS servers for this process: ${servers.join(", ")}`);
}

async function connectOnce(): Promise<Db> {
  const nextClient = new MongoClient(requireEnv("MONGODB_URI"), {
    serverSelectionTimeoutMS: 10_000,
  });
  await nextClient.connect();

  const nextDb = nextClient.db(process.env.DB_NAME ?? "refera-dev");
  await nextDb.command({ ping: 1 });

  client = nextClient;
  return nextDb;
}

export async function connectDb(): Promise<void> {
  applyDnsOverride();

  let lastError: unknown;
  for (let attempt = 1; attempt <= CONNECT_ATTEMPTS; attempt++) {
    try {
      db = await connectOnce();
      break;
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      console.error(
        `MongoDB connection attempt ${attempt}/${CONNECT_ATTEMPTS} failed: ${message}`,
      );

      if (attempt < CONNECT_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 2_000));
      }
    }
  }

  if (!db) {
    throw lastError instanceof Error
      ? lastError
      : new Error("Could not connect to MongoDB");
  }

  await users().createIndex({ email: 1 }, { unique: true });
  await savedReferences().createIndex({ userId: 1, key: 1 }, { unique: true });
  await searchHistory().createIndex({ userId: 1, createdAt: -1 });

  console.log("MongoDB connected");
}

export async function closeDb(): Promise<void> {
  await client?.close();
  client = undefined;
  db = undefined;
}

export const users = (): Collection<UserDoc> =>
  getDb().collection<UserDoc>("users");
export const savedReferences = (): Collection<SavedReferenceDoc> =>
  getDb().collection<SavedReferenceDoc>("savedReferences");
export const searchHistory = (): Collection<SearchHistoryDoc> =>
  getDb().collection<SearchHistoryDoc>("searchHistory");
