import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import links from "../../checks/links.js";

const box = () => mkdtempSync(join(tmpdir(), "avd-links-"));
const write = (root, name, content) => {
  const path = join(root, name);
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, content);
};

test("links: passes when local links, images, and anchors exist and ignores external/mail links", () => {
  const root = box();
  write(root, "docs/guide.md", "# Guide\n");
  write(root, "docs/img.png", "png");
  write(
    root,
    "README.md",
    [
      "See [guide](docs/guide.md#setup).",
      "![pic](docs/img.png)",
      "Jump [here](#top).",
      "Visit [site](https://example.com) or [mail](mailto:a@example.com).",
    ].join("\n"),
  );
  const r = links.look({ at: "README.md" }, { root });
  assert.equal(r.ok, true);
  assert.match(r.saw, /2 local link\(s\)/);
});

test("links: fails and names missing targets", () => {
  const root = box();
  write(root, "exists.md", "ok");
  write(root, "README.md", "[ok](exists.md) [gone](missing.md#intro) ![pic](assets/no.png)");
  const r = links.look({ at: "README.md" }, { root });
  assert.equal(r.ok, false);
  assert.match(r.saw, /2 broken link\(s\)/);
  assert.match(r.saw, /missing\.md#intro/);
  assert.match(r.saw, /assets\/no\.png/);
});

test("links: fails cleanly when the markdown file itself is missing", () => {
  const root = box();
  const r = links.look({ at: "NOPE.md" }, { root });
  assert.equal(r.ok, false);
  assert.match(r.saw, /does not exist/);
});
