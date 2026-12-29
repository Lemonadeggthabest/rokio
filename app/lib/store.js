import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";
import {
  ACCESSORY_TYPES,
  CLOTHING_KINDS,
  ITEM_KINDS,
  MAX_ITEM_NAME_LENGTH,
  MAX_ITEM_PRICE,
  parseVirtualAssetId,
  itemThumbUrl,
  virtualAssetId,
} from "@/app/lib/items";
import { PROFANITY_ERROR, findProfanity } from "@/app/lib/profanity";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const DB_VERSION = 2;

// When DATABASE_URL is set (for example a free Neon Postgres database) the
// whole database is kept in the cloud. The server keeps a copy in memory and
// writes every change back to the cloud database. Without DATABASE_URL the
// database stays in data/db.json for local development.
const CLOUD_DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";

// Next.js can load this file more than once in the same server process (one
// copy for pages, one for server actions, one for each API route). Keep the
// cloud cache and write queue on globalThis so every copy shares one database
// view and one ordered write queue.
const CLOUD_STATE_KEY = "__rokioCloudStoreState";

function getCloudState() {
  if (!globalThis[CLOUD_STATE_KEY]) {
    globalThis[CLOUD_STATE_KEY] = {
      sql: null,
      db: null,
      readyPromise: null,
      tablePromise: null,
      writeChain: Promise.resolve(),
    };
  }
  return globalThis[CLOUD_STATE_KEY];
}

function getCloudSql() {
  const state = getCloudState();
  if (!state.sql) state.sql = neon(CLOUD_DATABASE_URL);
  return state.sql;
}

async function ensureCloudTable() {
  const state = getCloudState();
  if (!state.tablePromise) {
    state.tablePromise = (async () => {
      const sql = getCloudSql();
      await sql`CREATE TABLE IF NOT EXISTS rokio_kv (
        id integer PRIMARY KEY,
        data jsonb NOT NULL
      )`;
    })().catch((error) => {
      state.tablePromise = null;
      throw error;
    });
  }
  await state.tablePromise;
}

export const BOT_USERNAME = "Rokio";
const BOT_ID = 1;
const FIRST_USER_ID = 2;

export const DAILY_BASE_REWARD = 30;
export const DAILY_REWARD_STEP = 20;
export const COMMUNITY_PRICE = 100;
export const OG_REWARD_AMOUNT = 40;

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 100;
const MAX_ROKIS_BALANCE = 1000000000;

function createBotRecord() {
  return createUserRecord({
    id: BOT_ID,
    username: BOT_USERNAME,
    displayName: BOT_USERNAME,
    passwordHash: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    isVerified: true,
    isOwner: true,
    bio: "Official Rokio account. News, updates and important messages from the Rokio team.",
  });
}

function createUserRecord(overrides = {}) {
  return {
    id: 0,
    username: "",
    displayName: "",
    passwordHash: null,
    createdAt: new Date().toISOString(),
    rokis: 0,
    isVerified: false,
    isOwner: false,
    isStaff: false,
    isAssetModerator: false,
    isAdmin: false,
    isBanned: false,
    sessionVersion: 0,
    bio: "",
    avatarOutfit: null,
    avatarHeadshot: null,
    dailyStreak: 0,
    lastDailyClaim: null,
    inventory: [],
    ...overrides,
  };
}

function emptyDb() {
  return {
    version: DB_VERSION,
    nextUserId: FIRST_USER_ID,
    nextMessageId: 1,
    nextTransactionId: 1,
    nextCommunityId: 1,
    nextItemId: 1,
    nextRankId: 1,
    users: [createBotRecord()],
    messages: [],
    transactions: [],
    communities: [],
    items: [],
  };
}

function writeDb(db) {
  if (CLOUD_DATABASE_URL) {
    const state = getCloudState();
    state.db = db;
    const snapshot = JSON.stringify(db);
    state.writeChain = state.writeChain
      .then(async () => {
        await ensureCloudTable();
        const sql = getCloudSql();
        await sql`INSERT INTO rokio_kv (id, data) VALUES (1, ${snapshot}::jsonb)
          ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`;
      })
      .catch((error) => {
        console.error("Rokio cloud database write failed:", error?.message || error);
      });
    return;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tempFile, DB_FILE);
}

function normalizeUser(raw) {
  const legacyRokis = raw.rokis !== undefined && raw.rokis !== null ? raw.rokis : raw.robux;
  return {
    id: Number(raw.id),
    username: raw.username,
    displayName: raw.displayName || raw.username,
    passwordHash: raw.passwordHash ?? null,
    createdAt: raw.createdAt,
    rokis: Math.max(0, Math.floor(Number(legacyRokis) || 0)),
    isVerified: Boolean(raw.isVerified),
    isOwner: Boolean(raw.isOwner),
    isStaff: Boolean(raw.isStaff),
    isAssetModerator: Boolean(raw.isAssetModerator),
    isAdmin: Boolean(raw.isAdmin),
    isBanned: Boolean(raw.isBanned),
    sessionVersion: Number(raw.sessionVersion) || 0,
    bio: raw.bio || "",
    avatarOutfit: raw.avatarOutfit ?? null,
    avatarHeadshot: typeof raw.avatarHeadshot === "string" ? raw.avatarHeadshot : null,
    dailyStreak: Number(raw.dailyStreak) || 0,
    lastDailyClaim: raw.lastDailyClaim || null,
    inventory: Array.isArray(raw.inventory)
      ? raw.inventory.map(Number).filter((value) => Number.isInteger(value) && value > 0)
      : [],
  };
}

// One-time upgrade from the original database shape: renames Robux to Rokis,
// makes the @Owner account an administrator with every badge and sends the
// OG Member reward message to every account that existed before the upgrade.
function migrateToV2(db) {
  for (const user of db.users) {
    if (
      user.id !== BOT_ID &&
      user.passwordHash &&
      String(user.username || "").toLowerCase() === "owner"
    ) {
      user.isAdmin = true;
      user.isOwner = true;
      user.isVerified = true;
      user.isStaff = true;
      user.isAssetModerator = true;
    }
  }
  for (const transaction of db.transactions) {
    if (typeof transaction.label === "string") {
      transaction.label = transaction.label.replace(/Robux/g, "Rokis");
    }
  }
  const now = new Date().toISOString();
  for (const user of db.users) {
    if (user.id === BOT_ID || !user.passwordHash) continue;
    db.messages.push({
      id: db.nextMessageId,
      fromUserId: BOT_ID,
      toUserId: user.id,
      subject: "Thanks for being an OG Member!",
      body: `Thanks for being an OG Member, you can claim ${OG_REWARD_AMOUNT} Rokis!`,
      createdAt: now,
      read: false,
      claim: { amount: OG_REWARD_AMOUNT, claimed: false, claimedAt: null },
    });
    db.nextMessageId += 1;
  }
}

function normalizeDb(parsed) {
  const db = {
    version: Number(parsed.version) || 1,
    nextUserId: Number(parsed.nextUserId) || FIRST_USER_ID,
    nextMessageId: Number(parsed.nextMessageId) || 1,
    nextTransactionId: Number(parsed.nextTransactionId) || 1,
    nextCommunityId: Number(parsed.nextCommunityId) || 1,
    nextItemId: Number(parsed.nextItemId) || 1,
    nextRankId: Number(parsed.nextRankId) || 1,
    users: Array.isArray(parsed.users) ? parsed.users.map(normalizeUser) : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    communities: Array.isArray(parsed.communities) ? parsed.communities : [],
    items: Array.isArray(parsed.items) ? parsed.items : [],
  };

  let dirty = false;
  if (!db.users.some((user) => user.id === BOT_ID)) {
    db.users.unshift(createBotRecord());
    dirty = true;
  }
  if (db.nextUserId < FIRST_USER_ID) db.nextUserId = FIRST_USER_ID;

  if (db.version < DB_VERSION) {
    migrateToV2(db);
    db.version = DB_VERSION;
    dirty = true;
  }

  return { db, dirty };
}

// Loads the database from the cloud database once per server process.
async function loadCloudDb() {
  const state = getCloudState();
  await ensureCloudTable();
  const sql = getCloudSql();
  const rows = await sql`SELECT data FROM rokio_kv WHERE id = 1`;
  let parsed = rows[0]?.data ?? null;
  if (parsed && typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      parsed = null;
    }
  }
  if (!parsed) {
    const fresh = emptyDb();
    state.db = fresh;
    writeDb(fresh);
    await state.writeChain;
    return fresh;
  }
  const { db, dirty } = normalizeDb(parsed);
  state.db = db;
  if (dirty) writeDb(db);
  return db;
}

// Must be awaited once before the synchronous store functions are called.
// Without DATABASE_URL this does nothing (local file database).
export async function ensureStoreReady() {
  if (!CLOUD_DATABASE_URL) return;
  const state = getCloudState();
  if (state.db) return;
  if (!state.readyPromise) {
    state.readyPromise = loadCloudDb().catch((error) => {
      state.readyPromise = null;
      throw error;
    });
  }
  await state.readyPromise;
}

// Waits until every queued cloud database write has finished.
export async function flushStoreWrites() {
  if (CLOUD_DATABASE_URL) await getCloudState().writeChain;
}

function readDb() {
  if (CLOUD_DATABASE_URL) {
    const state = getCloudState();
    if (!state.db) throw new Error("Rokio database is not loaded yet.");
    return state.db;
  }

  if (!fs.existsSync(DB_FILE)) {
    const fresh = emptyDb();
    writeDb(fresh);
    return fresh;
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    try {
      fs.renameSync(DB_FILE, path.join(DATA_DIR, `db.corrupt-${Date.now()}.json`));
    } catch {
      // ignore backup failure
    }
    const fresh = emptyDb();
    writeDb(fresh);
    return fresh;
  }

  const { db, dirty } = normalizeDb(parsed);
  if (dirty) writeDb(db);
  return db;
}

export function toPublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName || user.username,
    createdAt: user.createdAt,
    rokis: Number(user.rokis) || 0,
    isVerified: Boolean(user.isVerified),
    isOwner: Boolean(user.isOwner),
    isStaff: Boolean(user.isStaff),
    isAssetModerator: Boolean(user.isAssetModerator),
    isAdmin: Boolean(user.isAdmin),
    isBanned: Boolean(user.isBanned),
    bio: user.bio || "",
    avatarOutfit: user.avatarOutfit ?? null,
    avatarHeadshot: user.avatarHeadshot || null,
    dailyStreak: Number(user.dailyStreak) || 0,
    lastDailyClaim: user.lastDailyClaim || null,
    inventory: Array.isArray(user.inventory) ? [...user.inventory] : [],
  };
}

export function toUserSummary(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName || user.username,
    isVerified: Boolean(user.isVerified),
    isOwner: Boolean(user.isOwner),
    isStaff: Boolean(user.isStaff),
    isAssetModerator: Boolean(user.isAssetModerator),
    isAdmin: Boolean(user.isAdmin),
  };
}

export function hasAnyBadge(user) {
  return Boolean(user && (user.isVerified || user.isOwner || user.isStaff || user.isAssetModerator));
}

// ---- role helpers ---------------------------------------------------------

// Admin (@Owner), Staff and Asset Moderators may moderate other players'
// creations and communities.
export function canModerateAssets(user) {
  return Boolean(user && (user.isAdmin || user.isStaff || user.isAssetModerator));
}

// Admin and Staff can kick players (they are logged out immediately).
export function canKickUsers(user) {
  return Boolean(user && (user.isAdmin || user.isStaff));
}

// Changing Rokis balances, badges, bans and deleting accounts is reserved for
// the @Owner account.
export function canManageUsers(user) {
  return Boolean(user && user.isAdmin);
}

export function getUserRecord(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId < 1) return null;
  const db = readDb();
  return db.users.find((user) => user.id === numericId) || null;
}

export function getPublicUser(id) {
  const user = getUserRecord(id);
  return user ? toPublicUser(user) : null;
}

export function findUserRecordByLogin(identifier) {
  const lookup = String(identifier || "").trim().toLowerCase();
  if (!lookup) return null;
  const db = readDb();
  return (
    db.users.find(
      (user) =>
        user.username?.toLowerCase() === lookup ||
        (user.email && user.email.toLowerCase() === lookup)
    ) || null
  );
}

export function listPublicUsers() {
  return readDb().users.map(toPublicUser);
}

export function searchPublicUsers(keyword) {
  const query = String(keyword || "").trim().toLowerCase();
  if (!query) return [];
  return readDb()
    .users.filter(
      (user) =>
        user.username.toLowerCase().includes(query) ||
        (user.displayName || "").toLowerCase().includes(query)
    )
    .slice(0, 24)
    .map(toPublicUser);
}

// ---- accounts -------------------------------------------------------------

export function createAccount({ username, password, displayName }) {
  const cleanUsername = String(username || "").trim();
  const cleanPassword = String(password || "");
  const cleanDisplayName = String(displayName || "").trim().slice(0, 50) || cleanUsername;

  if (!USERNAME_PATTERN.test(cleanUsername)) {
    return {
      ok: false,
      error: "Username must be 3-20 characters and use only letters, numbers and underscores.",
    };
  }
  if (findProfanity(cleanUsername)) {
    return { ok: false, error: "That username isn't allowed on Rokio. Please choose a different name." };
  }
  if (findProfanity(cleanDisplayName)) {
    return { ok: false, error: "That display name isn't allowed on Rokio. Please choose a different name." };
  }
  if (cleanPassword.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (cleanPassword.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, error: "Password is too long." };
  }

  const db = readDb();
  const taken = db.users.some((user) => user.username.toLowerCase() === cleanUsername.toLowerCase());
  if (taken) {
    return { ok: false, error: "That username is already taken." };
  }

  const passwordHash = bcrypt.hashSync(cleanPassword, 10);
  const now = new Date().toISOString();
  const user = createUserRecord({
    id: db.nextUserId,
    username: cleanUsername,
    displayName: cleanDisplayName,
    passwordHash,
    createdAt: now,
  });
  db.nextUserId += 1;
  db.users.push(user);

  const bot = db.users.find((entry) => entry.id === BOT_ID);
  db.messages.push({
    id: db.nextMessageId,
    fromUserId: bot.id,
    toUserId: user.id,
    subject: `Welcome to ${BOT_USERNAME}!`,
    body: `Welcome to ${BOT_USERNAME} have fun !`,
    createdAt: now,
    read: false,
  });
  db.nextMessageId += 1;

  writeDb(db);
  return { ok: true, user: toPublicUser(user) };
}

export function updateAccountProfile(userId, { displayName, bio }) {
  const cleanDisplayName = String(displayName ?? "").trim().slice(0, 50);
  const cleanBio = String(bio ?? "").trim().slice(0, 1000);
  if (!cleanDisplayName) return { ok: false, error: "Display name cannot be empty." };
  if (findProfanity(cleanDisplayName)) {
    return { ok: false, error: `Display name: ${PROFANITY_ERROR}` };
  }
  if (findProfanity(cleanBio)) {
    return { ok: false, error: `About: ${PROFANITY_ERROR}` };
  }
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user) return { ok: false, error: "Account not found." };
  user.displayName = cleanDisplayName;
  user.bio = cleanBio;
  writeDb(db);
  return { ok: true, user: toPublicUser(user) };
}

export function updateAccountProfileBio(userId, bio) {
  const cleanBio = String(bio ?? "").trim().slice(0, 1000);
  if (findProfanity(cleanBio)) {
    return { ok: false, error: PROFANITY_ERROR };
  }
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user) return { ok: false, error: "Account not found." };
  user.bio = cleanBio;
  writeDb(db);
  return { ok: true, bio: cleanBio, user: toPublicUser(user) };
}

export function changeAccountPassword(userId, { currentPassword, newPassword }) {
  const current = String(currentPassword || "");
  const next = String(newPassword || "");
  if (next.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (next.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, error: "New password is too long." };
  }
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user?.passwordHash) return { ok: false, error: "Account not found." };
  if (!bcrypt.compareSync(current, user.passwordHash)) {
    return { ok: false, error: "Current password is incorrect." };
  }
  user.passwordHash = bcrypt.hashSync(next, 10);
  writeDb(db);
  return { ok: true };
}

// ---- messages -------------------------------------------------------------

function getInboxFromDb(db, userId) {
  const usersById = new Map(db.users.map((entry) => [entry.id, entry]));
  return db.messages
    .filter((message) => message.toUserId === Number(userId))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((message) => {
      const sender = usersById.get(message.fromUserId);
      return {
        id: message.id,
        subject: message.subject,
        body: message.body,
        createdAt: message.createdAt,
        read: Boolean(message.read),
        claim: message.claim
          ? {
              amount: Number(message.claim.amount) || 0,
              claimed: Boolean(message.claim.claimed),
              claimedAt: message.claim.claimedAt || null,
            }
          : null,
        from: {
          id: sender?.id ?? 0,
          username: sender?.username ?? "deleted",
          displayName: sender ? sender.displayName || sender.username : "Deleted User",
          isVerified: Boolean(sender?.isVerified),
          isOwner: Boolean(sender?.isOwner),
          isStaff: Boolean(sender?.isStaff),
          isAssetModerator: Boolean(sender?.isAssetModerator),
        },
      };
    });
}

export function listInbox(userId) {
  const db = readDb();
  if (!db.users.some((entry) => entry.id === Number(userId))) return [];
  return getInboxFromDb(db, userId);
}

export function unreadMessageCount(userId) {
  return listInbox(userId).filter((message) => !message.read).length;
}

export function markMessageRead(userId, messageId) {
  const db = readDb();
  const message = db.messages.find(
    (entry) => entry.id === Number(messageId) && entry.toUserId === Number(userId)
  );
  if (!message) return { ok: false, error: "Message not found." };
  if (!message.read) {
    message.read = true;
    writeDb(db);
  }
  return { ok: true, inbox: getInboxFromDb(db, userId) };
}

export function sendMessage({ fromUserId, toUsername, subject, body }) {
  const cleanRecipient = String(toUsername || "").trim().replace(/^@/, "");
  const cleanSubject = String(subject || "").trim().slice(0, 120);
  const cleanBody = String(body || "").trim().slice(0, 4000);

  if (!cleanRecipient) return { ok: false, error: "Enter a recipient username." };
  if (!cleanSubject) return { ok: false, error: "Enter a subject." };
  if (!cleanBody) return { ok: false, error: "Write a message first." };
  if (findProfanity(cleanSubject)) return { ok: false, error: `Subject: ${PROFANITY_ERROR}` };
  if (findProfanity(cleanBody)) return { ok: false, error: `Message: ${PROFANITY_ERROR}` };

  const db = readDb();
  const sender = db.users.find((entry) => entry.id === Number(fromUserId));
  if (!sender) return { ok: false, error: "You need to be logged in to send messages." };

  const recipient = db.users.find(
    (entry) => entry.username.toLowerCase() === cleanRecipient.toLowerCase()
  );
  if (!recipient) return { ok: false, error: `There is no Rokio account named "${cleanRecipient}".` };
  if (recipient.id === sender.id) return { ok: false, error: "You cannot send a message to yourself." };

  db.messages.push({
    id: db.nextMessageId,
    fromUserId: sender.id,
    toUserId: recipient.id,
    subject: cleanSubject,
    body: cleanBody,
    createdAt: new Date().toISOString(),
    read: false,
  });
  db.nextMessageId += 1;
  writeDb(db);
  return { ok: true, to: recipient.displayName || recipient.username };
}

// ---- OG Member reward -----------------------------------------------------

export function claimOgReward(userId, messageId) {
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user) return { ok: false, error: "You need to be logged in." };
  const message = db.messages.find(
    (entry) => entry.id === Number(messageId) && entry.toUserId === user.id
  );
  if (!message) return { ok: false, error: "Message not found." };
  const claim = message.claim;
  if (!claim || typeof claim !== "object") {
    return { ok: false, error: "This message has no reward to claim." };
  }
  if (claim.claimed) {
    return { ok: false, error: "You have already claimed this reward." };
  }
  const amount = Math.max(0, Math.floor(Number(claim.amount) || 0));
  user.rokis = (Number(user.rokis) || 0) + amount;
  claim.claimed = true;
  claim.claimedAt = new Date().toISOString();
  db.transactions.push({
    id: db.nextTransactionId,
    userId: user.id,
    amount,
    label: "OG Member reward",
    createdAt: claim.claimedAt,
  });
  db.nextTransactionId += 1;
  writeDb(db);
  return {
    ok: true,
    claimed: amount,
    rokis: user.rokis,
    inbox: getInboxFromDb(db, user.id),
  };
}

// ---- avatar ---------------------------------------------------------------

const HEADSHOT_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
const MAX_HEADSHOT_LENGTH = 1200000;

function cleanHeadshot(value) {
  if (typeof value !== "string") return null;
  if (value.length > MAX_HEADSHOT_LENGTH) return null;
  if (!HEADSHOT_PATTERN.test(value)) return null;
  return value;
}

export function saveAvatarOutfit(userId, outfitJson, headshot = undefined) {
  if (!outfitJson || typeof outfitJson !== "object") {
    return { ok: false, error: "Invalid avatar data." };
  }
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user) return { ok: false, error: "Account not found." };
  user.avatarOutfit = outfitJson;
  if (headshot === null) {
    user.avatarHeadshot = null;
  } else if (headshot !== undefined) {
    const picture = cleanHeadshot(headshot);
    if (picture) user.avatarHeadshot = picture;
  }
  writeDb(db);
  return { ok: true };
}

export function saveAvatarHeadshot(userId, headshot) {
  const picture = cleanHeadshot(headshot);
  if (!picture) return { ok: false, error: "Invalid avatar picture." };
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user) return { ok: false, error: "Account not found." };
  user.avatarHeadshot = picture;
  writeDb(db);
  return { ok: true };
}

export function resetAvatarOutfit(userId) {
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user) return { ok: false, error: "Account not found." };
  user.avatarOutfit = null;
  user.avatarHeadshot = null;
  writeDb(db);
  return { ok: true };
}

// ---- daily reward / transactions ------------------------------------------

function utcDayString(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function previousUtcDay(dayString) {
  const date = new Date(`${dayString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function nextUtcMidnight(now = new Date()) {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  ).toISOString();
}

export function dailyRewardForStreak(streak) {
  return DAILY_BASE_REWARD + (Math.max(1, streak) - 1) * DAILY_REWARD_STEP;
}

function buildDailyStatus(user, now = new Date()) {
  const today = utcDayString(now);
  const yesterday = previousUtcDay(today);
  const claimedToday = user.lastDailyClaim === today;
  let streak;
  if (claimedToday) {
    streak = Math.max(1, Number(user.dailyStreak) || 1);
  } else if (user.lastDailyClaim === yesterday) {
    streak = (Number(user.dailyStreak) || 0) + 1;
  } else {
    streak = 1;
  }
  return {
    balance: Number(user.rokis) || 0,
    claimedToday,
    streak,
    reward: dailyRewardForStreak(streak),
    today,
    nextResetAt: nextUtcMidnight(now),
    lastClaim: user.lastDailyClaim || null,
  };
}

export function getDailyRobuxStatus(userId, now = new Date()) {
  const user = getUserRecord(userId);
  if (!user) return null;
  return buildDailyStatus(user, now);
}

// Claims the UTC day's free Rokis. Day 1 pays 30, day 2 pays 50, and each
// consecutive UTC day adds 20 more. Missing a UTC day resets the streak.
export function claimDailyRobux(userId, now = new Date()) {
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user) return { ok: false, error: "Account not found." };

  const status = buildDailyStatus(user, now);
  if (status.claimedToday) {
    return { ok: false, error: "You have already claimed today's Rokis. Come back tomorrow!", status };
  }

  const reward = status.reward;
  user.rokis = (Number(user.rokis) || 0) + reward;
  user.dailyStreak = status.streak;
  user.lastDailyClaim = status.today;

  db.transactions.push({
    id: db.nextTransactionId,
    userId: user.id,
    amount: reward,
    label: `Daily Rokis · Day ${status.streak}`,
    createdAt: now.toISOString(),
  });
  db.nextTransactionId += 1;

  writeDb(db);
  return { ok: true, claimed: reward, status: buildDailyStatus(user, now) };
}

export function listTransactions(userId) {
  const db = readDb();
  return db.transactions
    .filter((entry) => entry.userId === Number(userId))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

// ---- admin / staff moderation ---------------------------------------------

function findActors(db, actorId) {
  const actor = db.users.find((entry) => entry.id === Number(actorId));
  return actor || null;
}

function findTargetUser(db, actor, targetId) {
  const target = db.users.find((entry) => entry.id === Number(targetId));
  if (!target) return { error: "Player not found." };
  if (target.id === BOT_ID) return { error: "The Rokio system account cannot be modified." };
  if (target.id === actor.id) return { error: "You cannot do that to your own account." };
  return { target };
}

export function adminSetRokis(actorId, targetId, rawAmount) {
  const db = readDb();
  const actor = findActors(db, actorId);
  if (!canManageUsers(actor)) return { ok: false, error: "Only @Owner can change Rokis balances." };
  const { target, error } = findTargetUser(db, actor, targetId);
  if (error) return { ok: false, error };

  const amount = Number(rawAmount);
  if (!Number.isInteger(amount) || amount < 0 || amount > MAX_ROKIS_BALANCE) {
    return { ok: false, error: "Enter a whole number of Rokis between 0 and 1,000,000,000." };
  }
  const previous = Number(target.rokis) || 0;
  if (previous !== amount) {
    target.rokis = amount;
    db.transactions.push({
      id: db.nextTransactionId,
      userId: target.id,
      amount: amount - previous,
      label: "Balance adjusted by @Owner",
      createdAt: new Date().toISOString(),
    });
    db.nextTransactionId += 1;
    writeDb(db);
  }
  return { ok: true, message: `@${target.username} now has ${amount.toLocaleString("en-US")} Rokis.`, user: toPublicUser(target) };
}

const BADGE_FIELDS = {
  verified: { field: "isVerified", label: "Verified" },
  staff: { field: "isStaff", label: "Staff" },
  assetModerator: { field: "isAssetModerator", label: "Asset Moderator" },
};

export function adminSetBadge(actorId, targetId, badge, enabled) {
  const db = readDb();
  const actor = findActors(db, actorId);
  if (!canManageUsers(actor)) return { ok: false, error: "Only @Owner can change badges." };
  const { target, error } = findTargetUser(db, actor, targetId);
  if (error) return { ok: false, error };
  const badgeInfo = BADGE_FIELDS[badge];
  if (!badgeInfo) return { ok: false, error: "Unknown badge." };
  if (target.isAdmin) {
    return { ok: false, error: "The @Owner account always keeps every badge." };
  }
  target[badgeInfo.field] = Boolean(enabled);
  writeDb(db);
  return {
    ok: true,
    message: enabled
      ? `${badgeInfo.label} badge added to @${target.username}.`
      : `${badgeInfo.label} badge removed from @${target.username}.`,
    user: toPublicUser(target),
  };
}

export function adminBan(actorId, targetId, banned) {
  const db = readDb();
  const actor = findActors(db, actorId);
  if (!canManageUsers(actor)) return { ok: false, error: "Only @Owner can ban players." };
  const { target, error } = findTargetUser(db, actor, targetId);
  if (error) return { ok: false, error };
  if (target.isAdmin) return { ok: false, error: "@Owner cannot be banned." };
  target.isBanned = Boolean(banned);
  if (banned) target.sessionVersion = (Number(target.sessionVersion) || 0) + 1;
  writeDb(db);
  return {
    ok: true,
    message: banned
      ? `@${target.username} has been banned and logged out.`
      : `@${target.username} has been unbanned.`,
    user: toPublicUser(target),
  };
}

export function adminKick(actorId, targetId) {
  const db = readDb();
  const actor = findActors(db, actorId);
  if (!canKickUsers(actor)) return { ok: false, error: "You do not have permission to kick players." };
  const { target, error } = findTargetUser(db, actor, targetId);
  if (error) return { ok: false, error };
  if (target.isAdmin) return { ok: false, error: "@Owner cannot be kicked." };
  target.sessionVersion = (Number(target.sessionVersion) || 0) + 1;
  writeDb(db);
  return { ok: true, message: `@${target.username} was kicked and logged out.`, user: toPublicUser(target) };
}

export function adminDeleteUser(actorId, targetId) {
  const db = readDb();
  const actor = findActors(db, actorId);
  if (!canManageUsers(actor)) return { ok: false, error: "Only @Owner can delete accounts." };
  const { target, error } = findTargetUser(db, actor, targetId);
  if (error) return { ok: false, error };
  if (target.isAdmin) return { ok: false, error: "@Owner cannot be deleted." };

  const removedId = target.id;
  db.users = db.users.filter((entry) => entry.id !== removedId);
  db.communities = db.communities.filter((community) => community.ownerId !== removedId);
  for (const community of db.communities) {
    community.members = community.members.filter((member) => member.userId !== removedId);
  }
  writeDb(db);
  return { ok: true, message: `Account @${target.username} was deleted.` };
}

// ---- communities ----------------------------------------------------------

function findCommunity(db, communityId) {
  return db.communities.find((community) => community.id === Number(communityId)) || null;
}

function resolveRankName(community, member) {
  if (member.userId === community.ownerId) return "Owner";
  const rank = (community.ranks || []).find((entry) => entry.id === member.rankId);
  return rank ? rank.name : "Member";
}

function toPublicCommunity(db, community, viewerId = null) {
  const owner = db.users.find((user) => user.id === community.ownerId) || null;
  const members = Array.isArray(community.members) ? community.members : [];
  const accepted = members.filter((member) => member.status === "member");
  const pending = members.filter((member) => member.status === "pending");
  const viewer = viewerId ? db.users.find((user) => user.id === Number(viewerId)) : null;
  const viewerMember = viewer ? members.find((member) => member.userId === viewer.id) : null;
  const isOwner = Boolean(viewer && community.ownerId === viewer.id);
  const canManage = Boolean(isOwner || canModerateAssets(viewer));
  return {
    id: community.id,
    name: community.name,
    description: community.description || "",
    ownerId: community.ownerId,
    owner: toUserSummary(owner),
    joinMode: community.joinMode === "manual" ? "manual" : "auto",
    createdAt: community.createdAt,
    memberCount: accepted.length,
    pendingCount: pending.length,
    rankCount: (community.ranks || []).length,
    price: COMMUNITY_PRICE,
    viewer: viewer
      ? {
          isOwner,
          isMember: Boolean(viewerMember && viewerMember.status === "member"),
          isPending: Boolean(viewerMember && viewerMember.status === "pending"),
          canManage,
          canModerate: canModerateAssets(viewer),
        }
      : null,
  };
}

export function createCommunity(userId, { name, description = "", joinMode = "auto" }) {
  const cleanName = String(name ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  const cleanDescription = String(description ?? "").trim().slice(0, 1000);
  if (cleanName.length < 3) return { ok: false, error: "Community name must be at least 3 characters." };
  if (findProfanity(cleanName)) return { ok: false, error: `Community name: ${PROFANITY_ERROR}` };
  if (findProfanity(cleanDescription)) return { ok: false, error: `Description: ${PROFANITY_ERROR}` };

  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user) return { ok: false, error: "You need to be logged in." };
  if ((Number(user.rokis) || 0) < COMMUNITY_PRICE) {
    return {
      ok: false,
      error: `Creating a community costs ${COMMUNITY_PRICE} Rokis — you only have ${Number(user.rokis) || 0}.`,
    };
  }
  const duplicate = db.communities.some(
    (community) => community.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (duplicate) return { ok: false, error: "A community with that name already exists." };

  user.rokis = (Number(user.rokis) || 0) - COMMUNITY_PRICE;
  const now = new Date().toISOString();
  const community = {
    id: db.nextCommunityId,
    name: cleanName,
    description: cleanDescription,
    ownerId: user.id,
    joinMode: joinMode === "manual" ? "manual" : "auto",
    createdAt: now,
    ranks: [{ id: db.nextRankId, name: "Member" }],
    members: [{ userId: user.id, rankId: null, status: "member", joinedAt: now }],
  };
  db.nextRankId += 1;
  db.nextCommunityId += 1;
  db.transactions.push({
    id: db.nextTransactionId,
    userId: user.id,
    amount: -COMMUNITY_PRICE,
    label: `Created community “${cleanName}”`,
    createdAt: now,
  });
  db.nextTransactionId += 1;
  writeDb(db);
  return { ok: true, community: toPublicCommunity(db, community, user.id), rokis: user.rokis };
}

export function listCommunities({ keyword = "" } = {}) {
  const db = readDb();
  const query = String(keyword || "").trim().toLowerCase();
  return db.communities
    .filter((community) => {
      if (!query) return true;
      return (
        community.name.toLowerCase().includes(query) ||
        (community.description || "").toLowerCase().includes(query)
      );
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((community) => toPublicCommunity(db, community));
}

export function getCommunity(communityId, viewerId = null) {
  const db = readDb();
  const community = findCommunity(db, communityId);
  if (!community) return null;
  const summary = toPublicCommunity(db, community, viewerId);
  const usersById = new Map(db.users.map((user) => [user.id, user]));
  const members = (community.members || [])
    .filter((member) => member.status === "member")
    .map((member) => {
      const user = usersById.get(member.userId);
      return {
        user: toUserSummary(user) || {
          id: member.userId,
          username: "deleted",
          displayName: "Deleted User",
        },
        rankId: member.rankId ?? null,
        rankName: resolveRankName(community, member),
        isOwner: member.userId === community.ownerId,
        joinedAt: member.joinedAt,
      };
    })
    .sort((a, b) => {
      if (a.isOwner !== b.isOwner) return a.isOwner ? -1 : 1;
      return a.joinedAt < b.joinedAt ? -1 : 1;
    });
  const pending = summary.viewer?.canManage
    ? (community.members || [])
        .filter((member) => member.status === "pending")
        .map((member) => ({
          user: toUserSummary(usersById.get(member.userId)) || {
            id: member.userId,
            username: "deleted",
            displayName: "Deleted User",
          },
          joinedAt: member.joinedAt,
        }))
    : [];
  return {
    ...summary,
    ranks: (community.ranks || []).map((rank) => ({ id: rank.id, name: rank.name })),
    members,
    pending,
  };
}

export function listUserCommunities(userId) {
  const db = readDb();
  const id = Number(userId);
  const joined = [];
  const pending = [];
  for (const community of db.communities) {
    const membership = (community.members || []).find((member) => member.userId === id);
    if (!membership) continue;
    const summary = toPublicCommunity(db, community, id);
    if (membership.status === "pending") pending.push(summary);
    else joined.push({ ...summary, rankName: resolveRankName(community, membership) });
  }
  return { joined, pending };
}

function canManageCommunity(actor, community) {
  return Boolean(actor && (actor.id === community.ownerId || canModerateAssets(actor)));
}

export function updateCommunity(actorId, communityId, { name, description, joinMode }) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const community = findCommunity(db, communityId);
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!community) return { ok: false, error: "Community not found." };
  if (!canManageCommunity(actor, community)) {
    return { ok: false, error: "Only the community owner or a Rokio moderator can edit this community." };
  }
  if (name !== undefined && name !== null) {
    const cleanName = String(name).trim().replace(/\s+/g, " ").slice(0, 40);
    if (cleanName.length < 3) return { ok: false, error: "Community name must be at least 3 characters." };
    if (findProfanity(cleanName)) return { ok: false, error: `Community name: ${PROFANITY_ERROR}` };
    const duplicate = db.communities.some(
      (entry) => entry.id !== community.id && entry.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) return { ok: false, error: "A community with that name already exists." };
    community.name = cleanName;
  }
  if (description !== undefined && description !== null) {
    const cleanDescription = String(description).trim().slice(0, 1000);
    if (findProfanity(cleanDescription)) return { ok: false, error: `Description: ${PROFANITY_ERROR}` };
    community.description = cleanDescription;
  }
  if (joinMode !== undefined && joinMode !== null) {
    community.joinMode = joinMode === "manual" ? "manual" : "auto";
  }
  writeDb(db);
  return { ok: true, message: "Community updated.", community: toPublicCommunity(db, community, actor.id) };
}

export function deleteCommunity(actorId, communityId) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const community = findCommunity(db, communityId);
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!community) return { ok: false, error: "Community not found." };
  if (!canManageCommunity(actor, community)) {
    return { ok: false, error: "Only the community owner or a Rokio moderator can delete this community." };
  }
  db.communities = db.communities.filter((entry) => entry.id !== community.id);
  writeDb(db);
  return { ok: true, message: `Community “${community.name}” was deleted.` };
}

export function joinCommunity(userId, communityId) {
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  const community = findCommunity(db, communityId);
  if (!user) return { ok: false, error: "You need to be logged in." };
  if (!community) return { ok: false, error: "Community not found." };
  if (community.ownerId === user.id) return { ok: false, error: "You own this community." };
  const existing = (community.members || []).find((member) => member.userId === user.id);
  if (existing) {
    return {
      ok: false,
      error: existing.status === "pending" ? "Your join request is already waiting for approval." : "You are already a member.",
    };
  }
  const manual = community.joinMode === "manual";
  community.members.push({
    userId: user.id,
    rankId: community.ranks?.[0]?.id ?? null,
    status: manual ? "pending" : "member",
    joinedAt: new Date().toISOString(),
  });
  writeDb(db);
  return {
    ok: true,
    message: manual ? "Join request sent — waiting for the owner to accept." : `You joined ${community.name}!`,
    community: toPublicCommunity(db, community, user.id),
  };
}

export function leaveCommunity(userId, communityId) {
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  const community = findCommunity(db, communityId);
  if (!user) return { ok: false, error: "You need to be logged in." };
  if (!community) return { ok: false, error: "Community not found." };
  if (community.ownerId === user.id) {
    return { ok: false, error: "Owners can't leave their own community — delete it instead." };
  }
  const before = (community.members || []).length;
  community.members = (community.members || []).filter((member) => member.userId !== user.id);
  if (community.members.length === before) return { ok: false, error: "You are not part of this community." };
  writeDb(db);
  return { ok: true, message: `You left ${community.name}.` };
}

export function respondJoinRequest(actorId, communityId, targetUserId, accept) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const community = findCommunity(db, communityId);
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!community) return { ok: false, error: "Community not found." };
  if (!canManageCommunity(actor, community)) {
    return { ok: false, error: "Only the community owner or a Rokio moderator can manage join requests." };
  }
  const membership = (community.members || []).find(
    (member) => member.userId === Number(targetUserId) && member.status === "pending"
  );
  if (!membership) return { ok: false, error: "Join request not found." };
  if (accept) {
    membership.status = "member";
    membership.joinedAt = new Date().toISOString();
  } else {
    community.members = community.members.filter((member) => member !== membership);
  }
  const target = db.users.find((user) => user.id === Number(targetUserId));
  writeDb(db);
  return {
    ok: true,
    message: accept
      ? `Accepted @${target?.username ?? "player"} into ${community.name}.`
      : `Declined @${target?.username ?? "player"}'s request.`,
  };
}

export function addCommunityRank(actorId, communityId, name) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const community = findCommunity(db, communityId);
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!community) return { ok: false, error: "Community not found." };
  if (!canManageCommunity(actor, community)) {
    return { ok: false, error: "Only the community owner or a Rokio moderator can add ranks." };
  }
  const cleanName = String(name ?? "").trim().replace(/\s+/g, " ").slice(0, 30);
  if (cleanName.length < 2) return { ok: false, error: "Rank names must be at least 2 characters." };
  if (cleanName.toLowerCase() === "owner") return { ok: false, error: "“Owner” is reserved." };
  if (findProfanity(cleanName)) return { ok: false, error: `Rank name: ${PROFANITY_ERROR}` };
  if ((community.ranks || []).some((rank) => rank.name.toLowerCase() === cleanName.toLowerCase())) {
    return { ok: false, error: "That rank already exists." };
  }
  if ((community.ranks || []).length >= 20) return { ok: false, error: "A community can have at most 20 ranks." };
  community.ranks = community.ranks || [];
  community.ranks.push({ id: db.nextRankId, name: cleanName });
  db.nextRankId += 1;
  writeDb(db);
  return { ok: true, message: `Rank “${cleanName}” added.` };
}

export function deleteCommunityRank(actorId, communityId, rankId) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const community = findCommunity(db, communityId);
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!community) return { ok: false, error: "Community not found." };
  if (!canManageCommunity(actor, community)) {
    return { ok: false, error: "Only the community owner or a Rokio moderator can remove ranks." };
  }
  const rank = (community.ranks || []).find((entry) => entry.id === Number(rankId));
  if (!rank) return { ok: false, error: "Rank not found." };
  community.ranks = community.ranks.filter((entry) => entry.id !== rank.id);
  for (const member of community.members || []) {
    if (member.rankId === rank.id) member.rankId = community.ranks[0]?.id ?? null;
  }
  writeDb(db);
  return { ok: true, message: `Rank “${rank.name}” removed.` };
}

export function setCommunityMemberRank(actorId, communityId, targetUserId, rankId) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const community = findCommunity(db, communityId);
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!community) return { ok: false, error: "Community not found." };
  if (!canManageCommunity(actor, community)) {
    return { ok: false, error: "Only the community owner or a Rokio moderator can change ranks." };
  }
  const member = (community.members || []).find(
    (entry) => entry.userId === Number(targetUserId) && entry.status === "member"
  );
  if (!member) return { ok: false, error: "Member not found." };
  if (member.userId === community.ownerId) return { ok: false, error: "The owner's rank can't be changed." };
  if (rankId === null || rankId === "" || Number(rankId) === 0) {
    member.rankId = null;
  } else {
    const rank = (community.ranks || []).find((entry) => entry.id === Number(rankId));
    if (!rank) return { ok: false, error: "Rank not found." };
    member.rankId = rank.id;
  }
  writeDb(db);
  return { ok: true, message: "Rank updated." };
}

export function removeCommunityMember(actorId, communityId, targetUserId) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const community = findCommunity(db, communityId);
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!community) return { ok: false, error: "Community not found." };
  if (!canManageCommunity(actor, community)) {
    return { ok: false, error: "Only the community owner or a Rokio moderator can remove members." };
  }
  if (Number(targetUserId) === community.ownerId) return { ok: false, error: "The owner can't be removed." };
  const before = community.members.length;
  community.members = community.members.filter((member) => member.userId !== Number(targetUserId));
  if (community.members.length === before) return { ok: false, error: "Member not found." };
  writeDb(db);
  return { ok: true, message: "Member removed from the community." };
}

// ---- marketplace items ----------------------------------------------------

function toPublicItem(db, item) {
  const creator = db.users.find((user) => user.id === item.creatorId) || null;
  return {
    id: item.id,
    kind: item.kind,
    name: item.name,
    price: Number(item.price) || 0,
    createdAt: item.createdAt,
    assetType: item.assetType || null,
    assetId: item.assetId ?? null,
    robloxAssetId: item.robloxAssetId ?? null,
    file: item.file ?? null,
    thumb: itemThumbUrl(item),
    creator: creator
      ? toUserSummary(creator)
      : { id: 0, username: "deleted", displayName: "Deleted User", isVerified: false, isOwner: false, isStaff: false, isAssetModerator: false, isAdmin: false },
  };
}

export function validateItemFields({ name, price }) {
  const cleanName = String(name ?? "").trim().replace(/\s+/g, " ").slice(0, MAX_ITEM_NAME_LENGTH);
  if (cleanName.length < 2) return { ok: false, error: "Item name must be at least 2 characters." };
  if (findProfanity(cleanName)) return { ok: false, error: `Item name: ${PROFANITY_ERROR}` };
  const numericPrice = typeof price === "string" ? Number(price.trim()) : Number(price);
  if (price === "" || price === null || price === undefined || !Number.isFinite(numericPrice)) {
    return { ok: false, error: "Enter a price in Rokis." };
  }
  if (!Number.isInteger(numericPrice) || numericPrice < 0 || numericPrice > MAX_ITEM_PRICE) {
    return { ok: false, error: `Price must be a whole number between 0 and ${MAX_ITEM_PRICE.toLocaleString("en-US")} Rokis.` };
  }
  return { ok: true, name: cleanName, price: numericPrice };
}

export function listItems({ keyword = "", kind = "all" } = {}) {
  const db = readDb();
  const query = String(keyword || "").trim().toLowerCase();
  const usersById = new Map(db.users.map((user) => [user.id, user]));
  return db.items
    .filter((item) => {
      if (kind && kind !== "all" && item.kind !== kind) return false;
      if (!query) return true;
      const creator = usersById.get(item.creatorId);
      return (
        item.name.toLowerCase().includes(query) ||
        (creator && creator.username.toLowerCase().includes(query))
      );
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((item) => toPublicItem(db, item));
}

export function getPublicItem(itemId) {
  const db = readDb();
  const item = db.items.find((entry) => entry.id === Number(itemId));
  return item ? toPublicItem(db, item) : null;
}

export function createClothingItem({ creatorId, kind, name, price, file, originalName = "" }) {
  if (!CLOTHING_KINDS.includes(kind)) return { ok: false, error: "Unknown clothing type." };
  const fields = validateItemFields({ name, price });
  if (!fields.ok) return fields;

  const db = readDb();
  const creator = db.users.find((entry) => entry.id === Number(creatorId));
  if (!creator) return { ok: false, error: "You need to be logged in." };

  const id = db.nextItemId;
  db.nextItemId += 1;
  const spec = ITEM_KINDS[kind];
  const item = {
    id,
    kind,
    name: fields.name,
    price: fields.price,
    creatorId: creator.id,
    createdAt: new Date().toISOString(),
    assetType: spec.assetType,
    assetId: virtualAssetId(id),
    robloxAssetId: null,
    file,
    originalName: String(originalName || "").slice(0, 120),
  };
  db.items.push(item);
  if (!creator.inventory.includes(id)) creator.inventory.push(id);
  writeDb(db);
  return { ok: true, item: toPublicItem(db, item) };
}

export function createAccessoryItem({ creatorId, name, price, assetType, robloxAssetId, file = null, originalName = "" }) {
  const fields = validateItemFields({ name, price });
  if (!fields.ok) return fields;

  const db = readDb();
  const creator = db.users.find((entry) => entry.id === Number(creatorId));
  if (!creator) return { ok: false, error: "You need to be logged in." };
  if (!creator.isAdmin) {
    return { ok: false, error: "Only @Owner can upload Roblox accessories." };
  }
  const typeInfo = ACCESSORY_TYPES.find((entry) => entry.value === assetType);
  if (!typeInfo) return { ok: false, error: "Choose an accessory type." };

  let storedFile = null;
  let robloxId = null;
  if (file) {
    storedFile = String(file);
  } else {
    const assetIdText = String(robloxAssetId ?? "").trim();
    if (!/^\d{1,16}$/.test(assetIdText)) {
      return { ok: false, error: "Choose a .rbxm or .rbxmx accessory file." };
    }
    robloxId = Number(assetIdText);
    if (!Number.isSafeInteger(robloxId) || robloxId <= 0 || robloxId > 9007199254740991) {
      return { ok: false, error: "Enter a valid Roblox accessory asset ID." };
    }
  }

  const id = db.nextItemId;
  db.nextItemId += 1;
  const item = {
    id,
    kind: "accessory",
    name: fields.name,
    price: fields.price,
    creatorId: creator.id,
    createdAt: new Date().toISOString(),
    assetType: typeInfo.value,
    assetId: storedFile ? virtualAssetId(id) : robloxId,
    robloxAssetId: storedFile ? null : robloxId,
    file: storedFile,
    originalName: String(originalName || "").slice(0, 120),
  };
  db.items.push(item);
  if (!creator.inventory.includes(id)) creator.inventory.push(id);
  writeDb(db);
  return { ok: true, item: toPublicItem(db, item) };
}

function canManageItem(actor, item) {
  return Boolean(actor && (actor.id === item.creatorId || canModerateAssets(actor)));
}

export function updateItem(actorId, itemId, { name, price }) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const item = db.items.find((entry) => entry.id === Number(itemId));
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!item) return { ok: false, error: "Item not found." };
  if (!canManageItem(actor, item)) {
    return { ok: false, error: "Only the creator or a Rokio moderator can edit this item." };
  }
  const fields = validateItemFields({ name, price });
  if (!fields.ok) return fields;
  item.name = fields.name;
  item.price = fields.price;
  writeDb(db);
  return { ok: true, message: "Item updated.", item: toPublicItem(db, item) };
}

const ITEM_THUMB_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
const MAX_ITEM_THUMB_LENGTH = 1200000;

// Stores a rendered preview picture for an item (used by uploaded .rbxm
// accessories, which have no uploaded image of their own).
export function saveItemThumb(actorId, itemId, thumbData) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const item = db.items.find((entry) => entry.id === Number(itemId));
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!item) return { ok: false, error: "Item not found." };
  if (!canManageItem(actor, item)) {
    return { ok: false, error: "Only the creator or a Rokio moderator can set this preview." };
  }
  if (
    typeof thumbData !== "string" ||
    thumbData.length > MAX_ITEM_THUMB_LENGTH ||
    !ITEM_THUMB_PATTERN.test(thumbData)
  ) {
    return { ok: false, error: "Invalid preview image." };
  }
  item.thumbData = thumbData;
  writeDb(db);
  return { ok: true };
}

export function deleteItem(actorId, itemId) {
  const db = readDb();
  const actor = findActors(db, actorId);
  const item = db.items.find((entry) => entry.id === Number(itemId));
  if (!actor) return { ok: false, error: "You need to be logged in." };
  if (!item) return { ok: false, error: "Item not found." };
  if (!canManageItem(actor, item)) {
    return { ok: false, error: "Only the creator or a Rokio moderator can delete this item." };
  }
  db.items = db.items.filter((entry) => entry.id !== item.id);
  for (const user of db.users) {
    user.inventory = (user.inventory || []).filter((id) => id !== item.id);
  }
  writeDb(db);
  return { ok: true, file: item.file || null, message: `“${item.name}” was deleted.` };
}

export function buyItem(actorId, itemId) {
  const db = readDb();
  const buyer = db.users.find((entry) => entry.id === Number(actorId));
  const item = db.items.find((entry) => entry.id === Number(itemId));
  if (!buyer) return { ok: false, error: "You need to be logged in." };
  if (!item) return { ok: false, error: "Item not found." };
  if (item.creatorId === buyer.id) {
    return { ok: false, error: "You created this item — it's already in your inventory." };
  }
  if ((buyer.inventory || []).includes(item.id)) {
    return { ok: false, error: "You already own this item." };
  }
  const price = Number(item.price) || 0;
  if ((Number(buyer.rokis) || 0) < price) {
    return { ok: false, error: `You need ${price} Rokis to buy this item.` };
  }
  buyer.rokis = (Number(buyer.rokis) || 0) - price;
  buyer.inventory = buyer.inventory || [];
  buyer.inventory.push(item.id);
  const now = new Date().toISOString();
  if (price > 0) {
    db.transactions.push({
      id: db.nextTransactionId,
      userId: buyer.id,
      amount: -price,
      label: `Purchased “${item.name}”`,
      createdAt: now,
    });
    db.nextTransactionId += 1;
    const creator = db.users.find((entry) => entry.id === item.creatorId);
    if (creator) {
      creator.rokis = (Number(creator.rokis) || 0) + price;
      db.transactions.push({
        id: db.nextTransactionId,
        userId: creator.id,
        amount: price,
        label: `Sale: “${item.name}”`,
        createdAt: now,
      });
      db.nextTransactionId += 1;
    }
  }
  writeDb(db);
  return {
    ok: true,
    message: price > 0 ? `You bought “${item.name}” for ${price} Rokis!` : `You got “${item.name}” for free!`,
    rokis: buyer.rokis,
    item: toPublicItem(db, item),
  };
}

export function listInventoryItems(userId) {
  const db = readDb();
  const user = db.users.find((entry) => entry.id === Number(userId));
  if (!user) return [];
  const ids = Array.isArray(user.inventory) ? user.inventory : [];
  const items = [];
  for (const id of ids) {
    const item = db.items.find((entry) => entry.id === Number(id));
    if (item) items.push(toPublicItem(db, item));
  }
  return items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

// Resolves a virtual asset/texture id back to the uploaded item that owns it.
export function getItemForVirtualAsset(rawId) {
  const parsed = parseVirtualAssetId(rawId);
  if (!parsed) return null;
  const db = readDb();
  const item = db.items.find((entry) => entry.id === parsed.itemId);
  if (!item) return null;
  if (item.kind === "accessory" && !item.file) return null;
  return { item, isTexture: parsed.isTexture };
}
