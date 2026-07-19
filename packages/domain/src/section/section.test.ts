import assert from "node:assert/strict";
import { test } from "node:test";
import { Section } from "./section.js";

test("Section.equalsはidで比較する", () => {
  const a = Section.create({ name: "午前", time: "06:00" });
  const b = { ...a, name: "午後" };
  assert.equal(Section.equals(a, b), true);
});
