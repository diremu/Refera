import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import emailjs from "@emailjs/browser";
import { users, savedReferences, searchHistory } from "./db.ts";
import { requireEnv } from "./shared.ts";
import type { PublicUser, SessionPayload, UserDoc } from "./types.ts";

export const SESSION_COOKIE = "refera_session";

const BCRYPT_ROUNDS = 12;
const SESSION_DAYS = 1;
const REMEMBER_DAYS = 30;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_.-]+$/;

function sessionSecret(): string {
  return requireEnv("JWT_SECRET");
}

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

function normalizeEmail(email: unknown): string {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function cleanString(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function fail(res: Response, status: number, error: string) {
  return res.status(status).json({ error });
}

function issueSession(res: Response, doc: UserDoc, remember: boolean) {
  const days = remember ? REMEMBER_DAYS : SESSION_DAYS;
  const token = jwt.sign(
    { sub: String(doc._id), username: doc.username } satisfies SessionPayload,
    sessionSecret(),
    { expiresIn: `${days}d` },
  );

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    // In production the frontend and API live on different hosts, so the
    // session cookie must be sent on cross-site requests (SameSite=None,
    // which browsers only accept together with Secure/HTTPS).
    sameSite: isProduction() ? "none" : "lax",
    secure: isProduction(),
    path: "/",
    // No maxAge for non-remembered sessions: the cookie is cleared when the browser closes.
    ...(remember ? { maxAge: days * 24 * 60 * 60 * 1000 } : {}),
  });
}

function clearSession(res: Response) {
  res.clearCookie(SESSION_COOKIE, {
    path: "/",
    sameSite: isProduction() ? "none" : "lax",
    secure: isProduction(),
  });
}

function readToken(req: Request): string | null {
  const fromCookie = req.cookies?.[SESSION_COOKIE];
  if (typeof fromCookie === "string" && fromCookie) return fromCookie;

  const header = req.headers.authorization;
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice("Bearer ".length).trim() || null;
  }
  return null;
}

/** Verifies the session cookie/bearer token and attaches the user id to the request. */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = readToken(req);
  if (!token) return fail(res, 401, "Not signed in");

  try {
    const payload = jwt.verify(token, sessionSecret()) as SessionPayload;
    if (!ObjectId.isValid(payload.sub))
      return fail(res, 401, "Invalid session");

    res.locals.userId = new ObjectId(payload.sub);
    res.locals.username = payload.username;
    next();
  } catch {
    clearSession(res);
    return fail(res, 401, "Session expired, sign in again");
  }
}

function joinedDate(createdAt: Date | string | undefined): string {
  const date = createdAt ? new Date(createdAt) : new Date();
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

async function toPublicUser(doc: UserDoc): Promise<PublicUser> {
  const userId = doc._id as ObjectId;
  const [savedReferencesCount, searchHistoryCount] = await Promise.all([
    savedReferences().countDocuments({ userId }),
    searchHistory().countDocuments({ userId }),
  ]);

  return {
    id: String(userId),
    username: doc.username,
    email: doc.email,
    name: doc.name || doc.username,
    role: doc.role || "Academic Researcher",
    bio: doc.bio || "",
    avatar: doc.avatar || "/popup-bg.jpg",
    joinedDate: joinedDate(doc.createdAt),
    savedReferencesCount,
    searchHistoryCount,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

function validateCredentials(
  res: Response,
  username: string,
  email: string,
  password: string,
) {
  if (
    username.length < 3 ||
    username.length > 30 ||
    !USERNAME_RE.test(username)
  ) {
    return fail(
      res,
      400,
      "Username must be 3-30 characters (letters, numbers, _ . -)",
    );
  }
  if (!EMAIL_RE.test(email)) {
    return fail(res, 400, "Enter a valid email address");
  }
  if (password.length < 8) {
    return fail(res, 400, "Password must be at least 8 characters");
  }
  return null;
}

export async function signUp(req: Request, res: Response) {
  const username = cleanString(req.body?.username, 30);
  const email = normalizeEmail(req.body?.email);
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";

  const invalid = validateCredentials(res, username, email, password);
  if (invalid) return invalid;

  try {
    const now = new Date();
    const doc: UserDoc = {
      username,
      email,
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      name: cleanString(req.body?.name, 80) || username,
      role: cleanString(req.body?.role, 80) || "Undergraduate",
      bio: cleanString(req.body?.bio, 500),
      avatar: "/popup-bg.jpg",
      createdAt: now,
      updatedAt: now,
    };
    const key = process.env.EMAILJS_PRIVATE_KEY;
    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const templateId = process.env.EMAILJS_TEMPLATE_ID;
    const result = await users().insertOne(doc);
    doc._id = result.insertedId;
    issueSession(res, doc, true);

    // Sending the welcome email is best-effort: a mail failure must not block
    // account creation or crash the process.
    if (key && serviceId && templateId) {
      try {
        emailjs.init({ publicKey: key });
        await emailjs.send(serviceId, templateId, { email, name: username });
      } catch (mailErr) {
        console.error("welcome email failed:", mailErr);
      }
    }

    return res.status(201).json({ user: await toPublicUser(doc) });
  } catch (err: unknown) {
    if ((err as { code?: number })?.code === 11000) {
      return fail(res, 409, "An account with that email already exists");
    }
    console.error("signup failed:", err);
    return fail(res, 500, "Could not create account");
  }
}

export async function signIn(req: Request, res: Response) {
  const email = normalizeEmail(req.body?.email);
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";
  const remember = req.body?.remember === true;

  if (!EMAIL_RE.test(email) || !password) {
    return fail(res, 400, "Email and password are required");
  }

  try {
    const doc = await users().findOne({ email });
    // Compare even when the user is missing so response timing doesn't leak accounts.
    const hash =
      doc?.passwordHash ??
      "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinva";
    const ok = await bcrypt.compare(password, hash);

    if (!doc || !ok) return fail(res, 401, "Incorrect email or password");

    issueSession(res, doc, remember);
    return res.json({ user: await toPublicUser(doc) });
  } catch (err) {
    console.error("signin failed:", err);
    return fail(res, 500, "Could not sign in");
  }
}

export function signOut(_req: Request, res: Response) {
  clearSession(res);
  return res.json({ ok: true });
}

export async function getCurrentUser(_req: Request, res: Response) {
  try {
    const doc = await users().findOne({ _id: res.locals.userId as ObjectId });
    if (!doc) {
      clearSession(res);
      return fail(res, 401, "Account not found");
    }
    return res.json({ user: await toPublicUser(doc) });
  } catch (err) {
    console.error("getCurrentUser failed:", err);
    return fail(res, 500, "Could not load profile");
  }
}

export async function updateProfile(req: Request, res: Response) {
  const userId = res.locals.userId as ObjectId;
  const updates: Partial<UserDoc> = { updatedAt: new Date() };

  const body = req.body ?? {};

  if (body.name !== undefined) {
    const name = cleanString(body.name, 80);
    if (!name) return fail(res, 400, "Name cannot be empty");
    updates.name = name;
  }

  if (body.username !== undefined) {
    const username = cleanString(body.username, 30);
    if (username.length < 3 || !USERNAME_RE.test(username)) {
      return fail(
        res,
        400,
        "Username must be 3-30 characters (letters, numbers, _ . -)",
      );
    }
    updates.username = username;
  }

  if (body.email !== undefined) {
    const email = normalizeEmail(body.email);
    if (!EMAIL_RE.test(email))
      return fail(res, 400, "Enter a valid email address");
    updates.email = email;
  }

  if (body.role !== undefined) updates.role = cleanString(body.role, 80);
  if (body.bio !== undefined) updates.bio = cleanString(body.bio, 500);
  if (body.avatar !== undefined) updates.avatar = cleanString(body.avatar, 500);

  try {
    const result = await users().findOneAndUpdate(
      { _id: userId },
      { $set: updates },
      { returnDocument: "after" },
    );

    if (!result) return fail(res, 404, "Account not found");
    return res.json({ user: await toPublicUser(result) });
  } catch (err: unknown) {
    if ((err as { code?: number })?.code === 11000) {
      return fail(res, 409, "That email is already in use");
    }
    console.error("updateProfile failed:", err);
    return fail(res, 500, "Could not update profile");
  }
}

export async function changePassword(req: Request, res: Response) {
  const userId = res.locals.userId as ObjectId;
  const currentPassword =
    typeof req.body?.currentPassword === "string"
      ? req.body.currentPassword
      : "";
  const newPassword =
    typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

  if (!currentPassword || newPassword.length < 8) {
    return fail(
      res,
      400,
      "Current password and a new password of at least 8 characters are required",
    );
  }

  try {
    const doc = await users().findOne({ _id: userId });
    if (!doc) return fail(res, 404, "Account not found");

    const ok = await bcrypt.compare(currentPassword, doc.passwordHash);
    if (!ok) return fail(res, 401, "Current password is incorrect");

    await users().updateOne(
      { _id: userId },
      {
        $set: {
          passwordHash: await bcrypt.hash(newPassword, BCRYPT_ROUNDS),
          updatedAt: new Date(),
        },
      },
    );

    return res.json({ ok: true });
  } catch (err) {
    console.error("changePassword failed:", err);
    return fail(res, 500, "Could not change password");
  }
}

export async function deleteAccount(req: Request, res: Response) {
  const userId = res.locals.userId as ObjectId;
  try {
    await Promise.all([
      users().deleteOne({ _id: userId }),
      savedReferences().deleteMany({ userId }),
      searchHistory().deleteMany({ userId }),
    ]);
    clearSession(res);
    return res.json({ ok: true });
  } catch (err) {
    console.error("deleteAccount failed:", err);
    return fail(res, 500, "Could not delete account");
  }
}
