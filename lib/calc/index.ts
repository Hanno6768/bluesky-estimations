import { buildingWithWorking } from "./building";
import { concreteWithWorking } from "./concrete";
import { inputSchema, type CalcInput } from "./input";
import { paintingWithWorking } from "./painting";
import { plasteringWithWorking } from "./plastering";
import type { CalcResult } from "./result";
import { tilingWithWorking } from "./tiling";

export * from "./constants";
export * from "./format";
export * from "./input";
export * from "./result";
export * from "./summary";

/** Each module validates its own input, including callers that import it directly. */
export function calculateWithWorking(input: CalcInput) {
  switch (input?.module) {
    case "concrete":
      return concreteWithWorking(input);
    case "building":
      return buildingWithWorking(input);
    case "plastering":
      return plasteringWithWorking(input);
    case "painting":
      return paintingWithWorking(input);
    case "tiling":
      return tilingWithWorking(input);
  }
  // Preserve the schema's field errors for a missing or unknown discriminator.
  inputSchema.parse(input);
  throw new Error("Missing calculation module");
}

export type CalcWorking = ReturnType<typeof calculateWithWorking>["working"];
type NumericKeys<T> = T extends unknown ? Exclude<keyof T, "module"> : never;
export type WorkingKey = NumericKeys<CalcWorking>;

/** Public entry point for both browser previews and trusted server writes. */
export function calculate(input: CalcInput): CalcResult {
  return calculateWithWorking(input).result;
}
