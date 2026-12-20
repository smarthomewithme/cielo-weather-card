// The shipped bundle must parse on ES2020 WebViews (older wall panels/kiosks);
// logical assignment (||=, &&=, ??=) is ES2021 and breaks the whole card there.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

test("src and dist contain no ES2021 logical assignment", () => {
  const files = readdirSync(new URL("../src/", import.meta.url))
    .filter((f) => f.endsWith(".js"))
    .map((f) => `../src/${f}`);
  files.push("../dist/cielo-shwm-weather-card.js");
  for (const file of files) {
    const code = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(code, /\|\|=|&&=|\?\?=/, `${file} uses ES2021 logical assignment`);
  }
});
