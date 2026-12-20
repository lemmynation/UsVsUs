import { z } from "zod";

// Shared schemas can load during client navigation. Select Zod's runtime
// parser before constructing them so its JIT capability probe never runs
// against the browser's script policy. Server-only parsing is unchanged.
if (typeof window !== "undefined") z.config({ jitless: true });

export { z };
