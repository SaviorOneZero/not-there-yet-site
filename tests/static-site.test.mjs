import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import test from "node:test";

const root = resolve(import.meta.dirname, "..");
const pages = ["index.html", "about.html", "faq.html", "release-notes.html", "support.html", "privacy.html", "age-suitability.html", "404.html"];
const read = (path) => readFile(join(root, path), "utf8");
const metadata = JSON.parse(await read("site-metadata.json"));
const siteUrl = new URL(metadata.siteUrl);
const fileByRoute = new Map(Object.entries(metadata.pages).map(([file, { path }]) => [path, file]));

async function assertLocalReference(value, source) {
  // Relative references must also work from the flat HTML pages on GitHub Pages.
  const url = new URL(value, new URL(source, siteUrl));
  if (url.origin !== siteUrl.origin) return;

  let file = fileByRoute.get(url.pathname) ?? decodeURIComponent(url.pathname.slice(1));
  let info = await stat(join(root, file)).catch(() => null);
  if (info?.isDirectory()) {
    file = join(file, "index.html");
    info = await stat(join(root, file)).catch(() => null);
  }
  assert.ok(info?.isFile(), `${source}: ${value} points to missing file ${file}`);

  const fragment = decodeURIComponent(url.hash.slice(1));
  if (!fragment || fragment.toLowerCase() === "top" || extname(file) !== ".html") return;

  const html = await read(file);
  const ids = [...html.matchAll(/<[a-z][\w:-]*\b[^>]*?\s+id\s*=\s*(["'])(.*?)\1/gi)];
  const namedAnchors = [...html.matchAll(/<a\b[^>]*?\s+name\s*=\s*(["'])(.*?)\1/gi)];
  assert.ok(
    [...ids, ...namedAnchors].some(([, , id]) => id === fragment),
    `${source}: ${value} points to missing fragment "${fragment}" in ${file}`,
  );
}

test("public pages retain their accessible static foundation", async () => {
  for (const page of pages) {
    const html = await read(page);
    assert.match(html, /<html lang="en">/);
    assert.match(html, /<meta name="viewport"/);
    assert.match(html, /<title>/);
    assert.match(html, /<main\b[^>]*id="main-content" tabindex="-1"/);
    assert.match(html, /skip-link/);
  }
});

test("local links and assets resolve", async () => {
  for (const page of pages) {
    const html = await read(page);
    for (const [, , value] of html.matchAll(/\s(?:href|src)\s*=\s*(["'])(.*?)\1/gi)) {
      await assertLocalReference(value, page);
    }
  }
});

test("stylesheet assets resolve", async () => {
  const stylesheet = "styles.css";
  const css = await read(stylesheet);
  for (const [, , quoted, unquoted] of css.matchAll(/url\(\s*(?:(["'])(.*?)\1|([^\s)]+))\s*\)/gi)) {
    await assertLocalReference(quoted ?? unquoted, stylesheet);
  }
});

test("social metadata uses the shared canonical preview image", async () => {
  const preview = new URL(metadata.socialImagePath, siteUrl);
  assert.equal(preview.origin, siteUrl.origin, "the social preview must be hosted on the canonical site");
  await assertLocalReference(preview.href, "site-metadata.json");

  for (const page of Object.keys(metadata.pages)) {
    const html = await read(page);
    for (const attribute of ['property="og:image"', 'name="twitter:image"']) {
      const images = [...html.matchAll(new RegExp(`<meta ${attribute} content="([^"]+)"`, "g"))];
      assert.deepEqual(
        images.map(([, value]) => value),
        [preview.href.replaceAll("&", "&amp;")],
        `${page}: ${attribute} must point to the shared social preview`,
      );
    }
  }
});

test("canonical host, attribution, and irreplaceable content stay present", async () => {
  const maintained = await Promise.all(pages.slice(0, 7).map(read));
  const combined = maintained.join("\n");
  assert.doesNotMatch(combined, /savioronezero\.github\.io/);
  assert.match(combined, /https:\/\/not-there-yet\.sync33\.com\//);
  assert.match(combined, /A Sync33 Laboratories product/);
  for (const phrase of ["Road Crew", "Great Britain", "Adventure Log", "Age Suitability", "v1.0", "v1.4"]) {
    assert.ok(combined.includes(phrase), `missing preserved content: ${phrase}`);
  }
  const home = maintained[0];
  assert.equal([...home.matchAll(/assets\/screenshots\//g)].length, 7, "seven product screenshots must remain");
});

test("plate and alphabet games describe line wins without requiring the full set", async () => {
  const home = await read("index.html");
  for (const title of ["License Plate Challenge", "Alphabet Hunt"]) {
    const description = home.match(new RegExp(`<h3>${title}</h3>\\s*<p>([^<]+)</p>`))?.[1];
    assert.ok(description, `missing game description for ${title}`);
    assert.match(description, /\b(line|row|column|diagonal)\b/i, title);
    assert.doesNotMatch(description, /all 50 states|every letter|all 26 letters/i, title);
  }
});

test("all main pages use the Sync33 support mailbox", async () => {
  for (const page of Object.keys(metadata.pages)) {
    const html = await read(page);
    const addresses = Array.from(html.matchAll(/href="mailto:([^"?]+)/g), ([, address]) => address);
    assert.ok(addresses.length > 0, `${page} needs a support link`);
    for (const address of addresses) assert.equal(address, "help@sync33.com", page);
  }
});
