/** Booking form rules, shared by the form and the server. */

export type Person = { name: string; age: number };
export type BookingInput = {
  name: string;
  phone: string;
  age: number;
  profession: string;
  others: Person[];
};
export type BookingRules = { minAge: number; maxAge: number; maxPerBooking: number };
/** Keyed by field: "name", "phone", "others.0.age", "terms", … */
export type FieldErrors = Record<string, string>;

/** Contact apps paste invisible marks around numbers, so those are dropped too. Ten digits, without +91 or a leading 0. Null if it isn't an Indian mobile number. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s()+.\p{Pd}\p{Cf}]/gu, "").replace(/^(?:91(?=\d{10}$)|0(?=\d{10}$))/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "";
}

// \u200c and \u200d join letters in Hindi and Gujarati names.
function nameError(name: string): string | null {
  if (name.length < 2) return "Enter the full name.";
  if (name.length > 60 || !/^[\p{L}\p{M}][\p{L}\p{M}\u200c\u200d .'’-]*$/u.test(name)) return "Use letters only, up to 60.";
  return null;
}

function parseAge(value: unknown): number {
  const text = typeof value === "number" ? String(value) : cleanText(value);
  return /^\d{1,3}$/.test(text) ? Number(text) : NaN;
}

function ageError(age: number, { minAge, maxAge }: BookingRules): string | null {
  if (Number.isNaN(age)) return "Enter the age in years.";
  return age < minAge || age > maxAge ? `Only ages ${minAge} to ${maxAge} can book this.` : null;
}

export function validateBooking(raw: unknown, rules: BookingRules): { value: BookingInput } | { errors: FieldErrors } {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const errors: FieldErrors = {};
  const add = (field: string, message: string | null) => { if (message) errors[field] = message; };

  const name = cleanText(v.name);
  add("name", nameError(name));
  const phone = normalizePhone(cleanText(v.phone));
  if (!phone) errors.phone = "Enter a 10-digit Indian mobile number.";
  const age = parseAge(v.age);
  add("age", ageError(age, rules));
  const profession = cleanText(v.profession);
  if (profession.length < 2 || profession.length > 60) errors.profession = "Enter your profession, up to 60 letters.";
  if (v.terms !== true) errors.terms = "Please accept the terms and refund rule.";

  const rawOthers = Array.isArray(v.others) ? v.others : [];
  if (rawOthers.length + 1 > rules.maxPerBooking) {
    return { errors: { ...errors, seats: `You can book up to ${rules.maxPerBooking} seats at once.` } };
  }
  const others = rawOthers.map((person, i) => {
    const p = (person && typeof person === "object" ? person : {}) as Record<string, unknown>;
    const other = { name: cleanText(p.name), age: parseAge(p.age) };
    add(`others.${i}.name`, nameError(other.name));
    add(`others.${i}.age`, ageError(other.age, rules));
    return other;
  });

  if (Object.keys(errors).length > 0) return { errors };
  return { value: { name, phone: phone!, age, profession, others } };
}
