// Normalize the `rrule` package across its ESM (default-export object) and CJS
// (named exports) builds, which differ depending on the bundler/runtime.
import * as rruleNs from 'rrule';

export const RRule: typeof import('rrule').RRule =
  ((rruleNs as any).RRule ?? (rruleNs as any).default?.RRule ?? (rruleNs as any).default) as typeof import('rrule').RRule;