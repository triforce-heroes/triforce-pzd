import { URL } from "node:url";

import { config } from "dotenv";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    alias: { "@": new URL("./src/", import.meta.url).pathname },
    env: config().parsed,
  },
});
