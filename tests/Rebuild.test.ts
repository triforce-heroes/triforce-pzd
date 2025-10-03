import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { getTestFiles } from "tests/common";
import { it, describe, expect } from "vitest";

import { rebuild } from "@/Rebuild";

describe("service Rebuild", () => {
  it.each(getTestFiles())("rebuild(%j)", (_fileName, file) => {
    const source = readFileSync(join(file.parentPath, file.name));
    const sourceRebuilded = rebuild(source, new Map());

    writeFileSync(`tests/fixtures/${file.name}.rebuilded`, sourceRebuilded);

    expect(sourceRebuilded.toString("hex")).toStrictEqual(
      source.toString("hex"),
    );
  });
});
