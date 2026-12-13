/** Error with an HTTP status, turned into a JSON response by the error handler. */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (msg, details) => new HttpError(400, msg, details);
export const notFound = (msg = "Not found.") => new HttpError(404, msg);
export const forbidden = (msg = "You don't have access to this.") => new HttpError(403, msg);
export const conflict = (msg) => new HttpError(409, msg);

/** Parse a positive integer route/query param or throw 400. */
export function intParam(value, name = "id") {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw badRequest(`Invalid ${name}.`);
  return n;
}

/**
 * Small schema validator. Each rule: { type, required, max, min, enum, pattern, nullable }.
 * Returns a clean object containing only known keys that were present in `input`.
 * With `partial: true` (for updates) missing fields are skipped instead of required.
 */
export function validate(input, schema, { partial = false } = {}) {
  const out = {};
  const errors = {};
  const body = input && typeof input === "object" ? input : {};

  for (const [key, rule] of Object.entries(schema)) {
    const present = Object.prototype.hasOwnProperty.call(body, key);
    let value = body[key];

    if (!present || value === undefined) {
      if (rule.required && !partial) errors[key] = "This field is required.";
      continue;
    }

    if (value === null || value === "") {
      if (rule.required) {
        errors[key] = "This field is required.";
      } else {
        out[key] = rule.type === "array" ? [] : null;
      }
      continue;
    }

    switch (rule.type) {
      case "string": {
        if (typeof value !== "string") { errors[key] = "Must be text."; break; }
        value = value.trim();
        if (rule.required && !value) { errors[key] = "This field is required."; break; }
        if (rule.min && value.length < rule.min) { errors[key] = `Must be at least ${rule.min} characters.`; break; }
        if (rule.max && value.length > rule.max) { errors[key] = `Must be at most ${rule.max} characters.`; break; }
        if (rule.enum && !rule.enum.includes(value)) { errors[key] = `Must be one of: ${rule.enum.join(", ")}.`; break; }
        if (rule.pattern && !rule.pattern.test(value)) { errors[key] = rule.message || "Invalid format."; break; }
        out[key] = value === "" ? null : value;
        break;
      }
      case "int": {
        const n = Number(value);
        if (!Number.isInteger(n)) { errors[key] = "Must be a whole number."; break; }
        if (rule.min !== undefined && n < rule.min) { errors[key] = `Must be at least ${rule.min}.`; break; }
        if (rule.max !== undefined && n > rule.max) { errors[key] = `Must be at most ${rule.max}.`; break; }
        out[key] = n;
        break;
      }
      case "bool":
        out[key] = Boolean(value);
        break;
      case "date": {
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
          errors[key] = "Must be a date (YYYY-MM-DD).";
          break;
        }
        out[key] = value;
        break;
      }
      case "array": {
        if (!Array.isArray(value)) { errors[key] = "Must be a list."; break; }
        const items = [...new Set(value.filter((v) => typeof v === "string").map((v) => v.trim()).filter(Boolean))];
        if (rule.max && items.length > rule.max) { errors[key] = `At most ${rule.max} items.`; break; }
        if (rule.itemMax && items.some((v) => v.length > rule.itemMax)) { errors[key] = `Each item must be at most ${rule.itemMax} characters.`; break; }
        out[key] = items;
        break;
      }
      default:
        out[key] = value;
    }
  }

  if (Object.keys(errors).length) {
    const first = Object.entries(errors)[0];
    throw badRequest(`${first[0]}: ${first[1]}`, errors);
  }
  return out;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
export const URL_RE = /^https?:\/\/\S+$/i;
