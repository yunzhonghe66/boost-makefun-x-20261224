// Entry for make.fun bounty boost-x-daily-20261224-2000.
// Validates POSTS.json and writes a normalized copy to the output directory.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const POST_URL_PATTERN = /^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/status\/[0-9]+$/;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function loadPosts(inputPath: string): string[] {
  let raw: string;
  try {
    raw = readFileSync(inputPath, "utf8");
  } catch {
    fail(`cannot read ${inputPath}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    fail(`${inputPath} is not valid JSON`);
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    fail('top level must be an object like {"posts":[...]}');
  }
  const keys = Object.keys(data);
  if (keys.length !== 1 || keys[0] !== "posts") {
    fail('top level must contain exactly one key: "posts"');
  }
  const posts: unknown = (data as { posts: unknown }).posts;
  if (!Array.isArray(posts)) fail('"posts" must be an array');
  if (posts.length < 1 || posts.length > 4) {
    fail(`"posts" must contain 1-4 URLs, got ${posts.length}`);
  }
  const seen = new Set<string>();
  for (const post of posts) {
    if (typeof post !== "string" || !POST_URL_PATTERN.test(post)) {
      fail(`invalid X post URL: ${JSON.stringify(post)}`);
    }
    if (seen.has(post)) fail(`duplicate X post URL (each post must be different): ${post}`);
    seen.add(post);
  }
  return posts as string[];
}

function main(): void {
  const inputDir = process.env.MAKEFUN_BOT_DIR ?? ".";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  const inputPath = join(inputDir, "POSTS.json");
  const outputPath = join(outputDir, "POSTS.json");
  const posts = loadPosts(inputPath);
  try {
    mkdirSync(outputDir, { recursive: true });
    writeFileSync(outputPath, JSON.stringify({ posts }, null, 2) + "\n", "utf8");
  } catch {
    fail(`cannot write ${outputPath}`);
  }
  console.log(`ok: wrote ${posts.length} post(s) to ${outputPath}`);
}

main();
