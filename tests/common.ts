import { globSync } from "node:fs";

export function getTestFiles() {
  return globSync("**/*.pzd", {
    cwd: process.env.SOURCES_PATH,
    withFileTypes: true,
  })
    .filter((file) => file.isFile())
    .map((file) => [file.name, file] as const);
}
