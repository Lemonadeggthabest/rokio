// Anti-swear filter for player-facing names and text on Rokio. Matching is
// case-insensitive, ignores punctuation/spacing and common leet substitutions,
// so "OWNERISAFUCKASS", "f.u.c.k" and "FuUuUck" are all caught.

const LEET_MAP = {
  0: "o",
  1: "i",
  2: "z",
  3: "e",
  4: "a",
  5: "s",
  6: "g",
  7: "t",
  8: "b",
  9: "g",
  "@": "a",
  $: "s",
  "!": "i",
  "|": "i",
  "+": "t",
  "(": "c",
};

// Blocked anywhere inside a word ("OWNERISAFUCKASS" contains "fuck").
const BLOCKED_SUBSTRINGS = [
  "nigger",
  "nigga",
  "niglet",
  "fuck",
  "fuk",
  "phuck",
  "shit",
  "bitch",
  "biatch",
  "cunt",
  "faggot",
  "fagot",
  "fag",
  "whore",
  "slut",
  "porn",
  "penis",
  "vagina",
  "dick",
  "cock",
  "pussy",
  "nazi",
  "hitler",
  "rape",
  "rapist",
  "pedo",
  "pedophile",
  "molest",
  "incest",
  "retard",
  "dildo",
  "boob",
  "tits",
  "titties",
  "horny",
  "nude",
  "nudes",
  "jizz",
  "wank",
  "twat",
  "piss",
  "bastard",
  "asshole",
  "asshat",
  "anus",
  "sex",
  "kys",
  "onlyfans",
  "milf",
  "negro",
  "chink",
  "kike",
  "tranny",
  "shemale",
  "hentai",
  "blowjob",
  "handjob",
  "cumshot",
  "creampie",
  "bdsm",
  "nigg",
  "fck",
  "fuk",
  "mthrfck",
  "d1ck",
];

// Innocent words that contain a blocked substring — removed before scanning.
const INNOCENT_WORDS = [
  "grape",
  "grapes",
  "drape",
  "drapes",
  "scrape",
  "scraper",
  "trapeze",
  "peacock",
  "cocktail",
  "cocktails",
  "hancock",
  "essex",
  "sussex",
  "middlesex",
  "analysis",
  "analyst",
  "analysts",
  "analyze",
  "canal",
  "canals",
  "document",
  "documents",
  "documentary",
  "accumulate",
  "circumstance",
  "circumstances",
  "assassin",
  "assassins",
  "classic",
  "classics",
  "class",
  "passion",
  "passive",
  "massive",
  "session",
  "sessions",
  "obsession",
  "progress",
  "congress",
  "express",
  "pressure",
  "sexton",
  "cockpit",
  "shuttlecock",
  "titrate",
  "title",
  "titles",
  "titan",
  "titans",
  "constitution",
  "substitute",
  "institute",
  "attitude",
  "gratitude",
  "altitude",
  "latitude",
  "cockatoo",
  "hitchcock",
  "dickens",
  "therapist",
  "therapists",
  "therapy",
];

function stripLeet(value) {
  let out = "";
  for (const char of value) {
    out += LEET_MAP[char] ?? char;
  }
  return out;
}

function collapseRepeats(value) {
  return value.replace(/(.)\1+/g, "$1");
}

function removeInnocent(value) {
  let out = value;
  for (const word of INNOCENT_WORDS) {
    if (out.includes(word)) out = out.split(word).join(" ");
  }
  return out;
}

const BLOCKED_SET = BLOCKED_SUBSTRINGS.map((word) => collapseRepeats(word));

function scanCandidate(candidate) {
  if (!candidate) return null;
  const variants = [candidate, collapseRepeats(candidate)];
  for (const [index, variant] of variants.entries()) {
    for (let i = 0; i < BLOCKED_SUBSTRINGS.length; i += 1) {
      const needle = index === 0 ? BLOCKED_SUBSTRINGS[i] : BLOCKED_SET[i];
      if (variant.includes(needle)) return BLOCKED_SUBSTRINGS[i];
    }
  }
  return null;
}

// Returns the blocked word found in the text, or null when it is clean.
export function findProfanity(text) {
  const raw = String(text ?? "").toLowerCase();
  if (!raw) return null;

  // Check each token separately (after leet + repeat normalisation) so innocent
  // words like "grape" can be excused, then check the joined squashed string so
  // "f u c k", "f-u-c-k" and "owner is a fuck ass" are caught as well.
  const tokens = raw.split(/[^a-z0-9]+/).filter(Boolean);
  for (const token of tokens) {
    const leet = removeInnocent(stripLeet(token));
    for (const piece of leet.split(/\s+/)) {
      const hit = scanCandidate(piece);
      if (hit) return hit;
    }
  }

  const squashed = raw.replace(/[^a-z0-9]+/g, "");
  const leetSquashed = stripLeet(squashed);
  const cleaned = removeInnocent(leetSquashed);
  for (const candidate of [cleaned, collapseRepeats(cleaned)]) {
    const hit = scanCandidate(candidate);
    if (hit) return hit;
  }

  // Also catch spaced-out letters such as "f u c k" or "n i g g e r".
  if (tokens.length >= 3 && tokens.every((token) => token.length === 1)) {
    const hit = scanCandidate(removeInnocent(stripLeet(tokens.join(""))));
    if (hit) return hit;
  }

  return null;
}

export function containsProfanity(text) {
  return findProfanity(text) !== null;
}

export const PROFANITY_ERROR = "That contains language that isn't allowed on Rokio. Please remove any swearing and try again.";
