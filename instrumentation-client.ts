import { config } from "zod/v4/core";

// Configure validation before browser schemas initialize. The strict CSP disallows dynamic code.
config({ jitless: true });
