// Rejects email addresses that can't belong to a real person:
//   1. bad format
//   2. reserved / example domains (example.com, *.test, *.invalid, ...)
//   3. obvious placeholder domains and names (fake.com, test.com, asdf@...)
//   4. disposable inbox services (mailinator, yopmail, 10minutemail, ...)
//   5. domains that cannot receive email (no MX record, or a "null MX")
//
// None of this proves the person owns the inbox; only a verification email can do that.
import dns from "node:dns/promises";
import MailChecker from "mailchecker";

const EMAIL_RE = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9_%+-])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

const RESERVED_TLDS = new Set(["test", "example", "invalid", "localhost", "local", "internal", "lan", "home", "corp", "onion"]);
const RESERVED_DOMAINS = new Set(["example.com", "example.net", "example.org", "example.edu"]);

// Second-level names people type when they don't want to give a real address.
const PLACEHOLDER_NAMES = new Set([
  "fake", "fakemail", "fakeemail", "test", "testing", "tester", "testmail", "example", "sample", "demo",
  "dummy", "placeholder", "abc", "abcd", "xyz", "xyzw", "asdf", "asd", "qwe", "qwerty", "aaa", "aaaa", "zzz",
  "temp", "tmp", "none", "noemail", "nomail", "null", "nil", "invalid", "foo", "bar", "foobar", "baz",
  "domain", "mydomain", "yourdomain", "website", "mywebsite", "company", "mycompany", "yourcompany",
  "someone", "somebody", "something", "anything", "nowhere", "blah", "random", "na", "nope",
]);
const PLACEHOLDER_LOCAL = new Set([
  "fake", "test", "testing", "asdf", "qwerty", "dummy", "none", "null", "noemail", "nomail",
  "noreply", "no-reply", "donotreply", "example", "sample", "someone", "nobody", "invalid",
]);

const REASON = {
  format: "Enter a valid email address.",
  fake: "Please use your real email address. Placeholder and example addresses aren't accepted.",
  disposable: "Disposable or temporary email addresses aren't accepted. Please use your personal or college email.",
  noMail: "This email domain can't receive email. Check for typos or use another address.",
};

// Common typos of big providers, so we can say "did you mean gmail.com?"
const TYPOS = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gmail.co": "gmail.com",
  "gmail.con": "gmail.com", "gnail.com": "gmail.com", "gmaill.com": "gmail.com", "gmal.com": "gmail.com",
  "yaho.com": "yahoo.com", "yahoo.co": "yahoo.com", "yahooo.com": "yahoo.com",
  "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com", "hotmail.co": "hotmail.com",
  "outlok.com": "outlook.com", "outlook.co": "outlook.com", "iclod.com": "icloud.com", "icloud.co": "icloud.com",
};

// Cache DNS answers so repeated checks (blur + submit) don't hit the network twice.
const mxCache = new Map();
const MX_TTL = 60 * 60 * 1000;

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("timeout"), { code: "ETIMEOUT" })), ms))]);
}

/** true = can receive mail, false = cannot, null = couldn't tell (DNS unreachable). */
async function canReceiveMail(domain) {
  const hit = mxCache.get(domain);
  if (hit && hit.expires > Date.now()) return hit.ok;
  let ok;
  try {
    const mx = await withTimeout(dns.resolveMx(domain), 4000);
    // A "null MX" (RFC 7505) is a single record with an empty exchange: the domain explicitly accepts no mail.
    ok = mx.some((r) => r.exchange && r.exchange !== ".");
  } catch (err) {
    if (err.code === "ENOTFOUND" || err.code === "ENODATA" || err.code === "ESERVFAIL") ok = false;
    else return null; // offline or DNS timeout: don't block sign-ups because of our own network
  }
  mxCache.set(domain, { ok, expires: Date.now() + MX_TTL });
  return ok;
}

/**
 * Returns { ok: true, email } with the normalized address, or { ok: false, reason, suggestion? }.
 */
export async function checkEmail(raw) {
  const email = String(raw ?? "").trim().toLowerCase();
  if (email.length > 191 || !EMAIL_RE.test(email) || email.includes("..")) return { ok: false, reason: REASON.format };

  const [local, domain] = email.split("@");
  if (TYPOS[domain]) {
    return { ok: false, reason: `Did you mean ${local}@${TYPOS[domain]}?`, suggestion: `${local}@${TYPOS[domain]}` };
  }

  const labels = domain.split(".");
  const tld = labels.at(-1);
  // "fake.com" -> "fake", "fake.co.in" -> "fake"
  const name = labels.length >= 3 && labels.at(-2).length <= 3 ? labels.at(-3) : labels.at(-2);

  if (RESERVED_TLDS.has(tld) || RESERVED_DOMAINS.has(domain) || labels.includes("example")) return { ok: false, reason: REASON.fake };
  if (PLACEHOLDER_NAMES.has(name) || PLACEHOLDER_LOCAL.has(local) || /^(.)\1+$/.test(local) || /^(.)\1+$/.test(name)) {
    return { ok: false, reason: REASON.fake };
  }
  if (!MailChecker.isValid(email)) return { ok: false, reason: REASON.disposable };

  const mail = await canReceiveMail(domain);
  if (mail === false) return { ok: false, reason: REASON.noMail };
  if (mail === null) console.warn(`[email-check] DNS lookup failed for ${domain}; allowing sign-up`);

  return { ok: true, email };
}
