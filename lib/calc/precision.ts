import Decimal from "decimal.js";
import { DECIMAL_PRECISION } from "./constants";

// A private context prevents other users of decimal.js from changing estimates.
export const Amount = Decimal.clone({
  precision: DECIMAL_PRECISION,
  rounding: Decimal.ROUND_HALF_UP,
});
