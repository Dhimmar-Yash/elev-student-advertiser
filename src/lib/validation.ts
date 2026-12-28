import { isValidAreaId } from "./areas";

/**
 * Phone numbers must contain only numeric digits (0-9) and be 1 to 10 digits long.
 */
export const PHONE_MAX_DIGITS = 10;
export const PHONE_REGEX = /^\d{1,10}$/;

export interface PhoneValidationResult {
  valid: boolean;
  value: string;
  errorKey?: "empty" | "nonNumeric" | "tooLong";
  errorMessage?: string;
}

export interface BulkPhoneValidationResult {
  validNumbers: string[];
  invalidEntries: {
    value: string;
    reason: "nonNumeric" | "tooLong";
  }[];
  hasErrors: boolean;
}

export function validatePhoneNumber(raw: unknown): PhoneValidationResult {
  if (typeof raw !== "string" && typeof raw !== "number") {
    return {
      valid: false,
      value: "",
      errorKey: "nonNumeric",
      errorMessage: "Phone number must contain only digits (0-9), max 10 digits.",
    };
  }
  const trimmed = String(raw).trim();
  if (!trimmed) {
    return {
      valid: false,
      value: "",
      errorKey: "empty",
      errorMessage: "Phone number cannot be empty.",
    };
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      value: trimmed,
      errorKey: "nonNumeric",
      errorMessage: "Only numeric digits (0-9) are allowed, maximum 10 digits.",
    };
  }
  if (trimmed.length > PHONE_MAX_DIGITS) {
    return {
      valid: false,
      value: trimmed,
      errorKey: "tooLong",
      errorMessage: `Phone number cannot exceed ${PHONE_MAX_DIGITS} digits.`,
    };
  }
  return {
    valid: true,
    value: trimmed,
  };
}

/**
 * Splits a multi-value string (newlines, commas, semicolons, tabs) and validates every entry.
 */
export function parseAndValidatePhoneList(rawText: string): BulkPhoneValidationResult {
  const tokens = rawText
    .split(/[\n,;\t]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);

  const validSet = new Set<string>();
  const invalidEntries: { value: string; reason: "nonNumeric" | "tooLong" }[] = [];

  for (const token of tokens) {
    const check = validatePhoneNumber(token);
    if (check.valid) {
      validSet.add(check.value);
    } else if (check.errorKey === "tooLong" || check.errorKey === "nonNumeric") {
      invalidEntries.push({ value: token, reason: check.errorKey });
    }
  }

  return {
    validNumbers: Array.from(validSet),
    invalidEntries,
    hasErrors: invalidEntries.length > 0,
  };
}

/**
 * Validates an array of phone numbers (used on client submit and backend API routes).
 */
export function validatePhoneArray(numbers: unknown): {
  valid: boolean;
  sanitized: string[];
  invalidValues: string[];
  error?: string;
} {
  if (!Array.isArray(numbers)) {
    return {
      valid: false,
      sanitized: [],
      invalidValues: [],
      error: "phoneNumbers must be an array of numeric strings (max 10 digits each).",
    };
  }

  const sanitizedSet = new Set<string>();
  const invalidValues: string[] = [];

  for (const item of numbers) {
    const result = validatePhoneNumber(item);
    if (result.valid) {
      sanitizedSet.add(result.value);
    } else {
      invalidValues.push(String(item));
    }
  }

  if (invalidValues.length > 0) {
    return {
      valid: false,
      sanitized: Array.from(sanitizedSet),
      invalidValues,
      error: `Invalid phone number(s): ${invalidValues.join(", ")}. Only numeric digits (max 10 digits) are allowed.`,
    };
  }

  return {
    valid: true,
    sanitized: Array.from(sanitizedSet),
    invalidValues: [],
  };
}

export function validateAreaId(areaId: unknown): {
  valid: boolean;
  areaId?: number;
  error?: string;
} {
  const numeric = typeof areaId === "string" && areaId.trim() !== "" ? Number(areaId) : areaId;
  if (!isValidAreaId(numeric)) {
    return {
      valid: false,
      error: "Please select a valid area from the dropdown list.",
    };
  }
  return {
    valid: true,
    areaId: numeric,
  };
}
