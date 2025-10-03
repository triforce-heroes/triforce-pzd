import { readFileSync } from "node:fs";
import { join } from "node:path";

import { getTestFiles } from "tests/common";
import { describe, expect, it } from "vitest";

import { extract } from "@/Extract";

describe("service Extract", () => {
  it.each(getTestFiles())("extract(%j)", async (_fileName, file) => {
    expect.assertions(1);

    const entries = extract(readFileSync(join(file.parentPath, file.name)));

    await expect(entries).toMatchFileSnapshot(`fixtures/${file.name}.snap`);
  });
});
