import { writeFileSync } from "node:fs";
import { argv, stdout } from "node:process";

import { transformFileSync } from "@swc/core";
import { watch } from "chokidar";
import { buildSync } from "esbuild";

function build(entryPoints, outfile) {
  buildSync({
    bundle: true,
    entryPoints,
    outfile,
    platform: "node",
    target: "esnext",
    format: "esm",
    external: ["@triforce-heroes/triforce-core"],
    allowOverwrite: true,
    logLevel: "silent",
  });

  const { code } = transformFileSync(outfile, {
    jsc: {
      target: "es2024",
      loose: true,
      minify: {
        mangle: true,
        compress: {
          defaults: true,
          arguments: true,
          passes: 3,
        },
      },
      baseUrl: "./dist",
      paths: {
        "@/*": ["./*"],
      },
    },
    test: ".*\\.js$",
    minify: true,
  });

  writeFileSync(outfile, code);

  // eslint-disable-next-line no-undef
  process.stdout.write(
    `Built ${outfile}: ${(code.length / 1024).toFixed(1)}KB\n`,
  );
}

function rebuild() {
  stdout.write("Rebuilding...\n");

  build(["./src/Extract.ts"], "./dist/Extract.js");
  build(["./src/Rebuild.ts"], "./dist/Rebuild.js");

  stdout.write("\n");
}

if (argv.includes("--watch")) {
  stdout.write("Watching...\n");

  watch("./src", { ignoreInitial: true }).on("all", rebuild);
}

rebuild();
