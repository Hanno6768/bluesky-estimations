import { z } from "zod";

// Reject control characters, lone UTF-16 surrogates and code points that
// cannot be stored in a spreadsheet cell. Preserve Arabic joining marks.
export function plainText(max: number, multiline = false) {
  return z
    .string()
    .trim()
    .max(max, "tooLong")
    .refine((value) => {
      const content = multiline ? value.replace(/[\r\n\t]/g, "") : value;
      return !/[\p{Cc}\p{Cs}\uFFFE\uFFFF]/u.test(content);
    }, "invalidText");
}

export function requiredText(max: number, multiline = false) {
  return plainText(max, multiline).refine((value) => /[^\s\p{Cf}]/u.test(value), "requiredText");
}
