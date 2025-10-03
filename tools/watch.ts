import { globSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chunk } from "@triforce-heroes/triforce-core/Array";
import { generateQuery } from "@triforce-heroes/triforce-publisher";
import dotenv from "dotenv";

import { extract } from "@/Extract";

dotenv.config({ quiet: true });

const languages = new Set(["en", "fr", "de", "ja"]);

const entries = new Map<string, Map<number, Map<string, Set<string>>>>();
const letters = new Set<number>();

for (const language of languages) {
  const sources = globSync(`**/*.${language}.pzd`, {
    cwd: process.env.SOURCES_PATH,
    withFileTypes: true,
  }).filter((file) => file.isFile());

  for (const source of sources) {
    const sourceKey = source.name.slice(0, -7);
    const sourceEntries = extract(
      readFileSync(join(source.parentPath, source.name)),
    );

    if (!entries.has(sourceKey)) {
      entries.set(sourceKey, new Map());
    }

    const entriesSource = entries.get(sourceKey)!;

    for (const [entryId, entry] of sourceEntries) {
      if (entry === "") {
        continue;
      }

      if (!entriesSource.has(entryId)) {
        entriesSource.set(entryId, new Map());
      }

      const entryMessages = entriesSource.get(entryId)!;

      if (!entryMessages.has(entry)) {
        entryMessages.set(entry, new Set());

        for (const letter of entry) {
          letters.add(letter.codePointAt(0)!);
        }
      }

      entryMessages.get(entry)!.add(language);
    }
  }
}

const processedEntries = [...entries.entries()].flatMap(
  ([resource, references]) =>
    [...references.entries()].map(([reference, messages]) => ({
      resource,
      reference,
      sources: Object.fromEntries(
        [...messages.entries()].map(([message, messageLanguages]) => [
          message,
          [...messageLanguages],
        ]),
      ),
    })),
);
writeFileSync("entries.json", JSON.stringify(processedEntries, null, "\t"));

writeFileSync(
  "letters.txt",
  [...letters].sort((letterA, letterB) => letterA - letterB).join(","),
);

writeFileSync(
  "uniques.json",
  JSON.stringify(
    [
      ...new Set(
        [...entries.values()].flatMap((entry) =>
          [...entry.values()].flatMap((messages) => [...messages.keys()]),
        ),
      ),
    ],
    null,
    "\t",
  ),
);

const chunkEntries = chunk(processedEntries, 250);
const chunkDate = Date.now();

writeFileSync(
  "query.sql",

  chunkEntries
    .map((partialEntries) => generateQuery(5, partialEntries, chunkDate)!)
    .join(";\n\n"),
);
