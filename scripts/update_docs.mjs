#!/usr/bin/env node
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DOC_URL = "https://dev.moysklad.ru/doc/api/remap/1.2/";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REF_DIR = path.join(ROOT, "references");
const RAW_DIR = path.join(REF_DIR, "raw");

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.text();
}

function extractChunkMaps(runtimeJs) {
  const namesMatch = runtimeJs.match(/m\.u=d=>\(\{([\s\S]*?)\}\[d\]\+"\."\+\{/);
  const hashesMatch = runtimeJs.match(/\}\[d\]\+"\."\+\{([\s\S]*?)\}\[d\]\+"\.js"\)/);
  if (!namesMatch || !hashesMatch) {
    throw new Error("Could not locate webpack chunk maps");
  }

  const parseMap = (body) => {
    const map = new Map();
    const re = /(\d+):"([^"]+)"/g;
    let match;
    while ((match = re.exec(body))) {
      map.set(match[1], match[2]);
    }
    return map;
  };

  const names = parseMap(namesMatch[1]);
  const hashes = parseMap(hashesMatch[1]);
  return [...names.entries()]
    .filter(([id, name]) => name.startsWith("md-"))
    .map(([id, name]) => ({ id, name, hash: hashes.get(id) }))
    .filter((chunk) => chunk.hash);
}

function chunkNameToDocPath(name) {
  const raw = name.replace(/^md-/, "").replace(/-md$/, "");
  const prefixes = ["audit", "changelog", "dictionaries", "documents", "notification", "notifications", "reports", "workbook"];
  for (const prefix of prefixes) {
    if (raw.startsWith(`${prefix}-`)) {
      return `${prefix}/${raw.slice(prefix.length + 1)}.md`;
    }
  }
  return `${raw}.md`;
}

function decodeMarkdownFromChunk(js, chunkName) {
  const literal = js.match(/const\s+\w+=(['"])(?:\\.|(?!\1)[^\\])*\1/)?.[0].replace(/^const\s+\w+=/, "");
  if (!literal) {
    throw new Error(`Could not locate markdown string literal in chunk ${chunkName}`);
  }
  return Function(`"use strict"; return ${literal};`)();
}

function getTitle(markdown, fallback) {
  const heading = markdown.match(/^#{1,3}\s+(.+)$/m);
  return heading ? heading[1].replace(/\s+/g, " ").trim() : fallback;
}

function categoryFor(filePath) {
  if (filePath.startsWith("workbook/")) return "workbook";
  if (filePath.startsWith("dictionaries/")) return "dictionaries";
  if (filePath.startsWith("documents/")) return "documents";
  if (filePath.startsWith("reports/")) return "reports";
  if (filePath.startsWith("notification/")) return "notification";
  if (filePath.startsWith("audit/")) return "audit";
  if (filePath.startsWith("changelog/")) return "changelog";
  return "core";
}

function endpointHints(markdown) {
  const endpoints = new Set();
  const re = /\b(?:GET|POST|PUT|DELETE)\s+(\/api\/remap\/1\.2\/[^\s`<]+)/g;
  let match;
  while ((match = re.exec(markdown))) {
    endpoints.add(`${match[0]}`);
  }
  return [...endpoints].slice(0, 12);
}

function makeIndex(entries) {
  const byCategory = new Map();
  for (const entry of entries) {
    const list = byCategory.get(entry.category) ?? [];
    list.push(entry);
    byCategory.set(entry.category, list);
  }

  const order = ["core", "workbook", "dictionaries", "documents", "reports", "notification", "audit", "changelog"];
  const lines = [
    "# MoySklad Remap API Reference Index",
    "",
    `Source: ${DOC_URL}`,
    `Generated: ${new Date().toISOString()}`,
    "",
    "Use this file to choose the smallest raw Markdown file needed for the task. Read `quick-reference.md` first for common API rules.",
    "",
  ];

  for (const category of order) {
    const list = byCategory.get(category);
    if (!list?.length) continue;
    lines.push(`## ${category}`);
    for (const entry of list.sort((a, b) => a.filePath.localeCompare(b.filePath))) {
      lines.push(`- [${entry.filePath}](raw/${entry.filePath}) - ${entry.title}`);
      if (entry.endpoints.length) {
        lines.push(`  Endpoints: ${entry.endpoints.join("; ")}`);
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

function makeQuickReference(entries, docs) {
  const wanted = ["_general.md", "_errors.md", "_restrictions.md", "_async.md", "rate-limits.md"];
  const lines = [
    "# MoySklad Remap API Quick Reference",
    "",
    "This is a compact orientation layer. For exact fields, filters, payload examples, and endpoint-specific constraints, read the matching file under `raw/` from `api-index.md`.",
    "",
    "## Core Rules",
    "- Base URL: `https://api.moysklad.ru/api/remap/1.2/`.",
    "- Authenticate with `Authorization: Bearer <Access-Token>` or Basic Auth when explicitly needed.",
    "- Send and accept JSON with `Content-Type: application/json` and `Accept-Encoding: gzip` where the client supports it.",
    "- Prefer links from `meta.href` when updating related entities. Use object references with `meta` instead of inventing ids.",
    "- Before writing code, confirm endpoint-specific required fields, permissions, filters, expansion rules, and rate limits from the raw docs.",
    "",
    "## Frequently Needed Raw Docs",
    "- General API/auth: `raw/_general.md`",
    "- Errors: `raw/_errors.md`",
    "- Restrictions: `raw/_restrictions.md`",
    "- Async tasks: `raw/_async.md`",
    "- Rate limits: `raw/rate-limits.md`",
    "- Filtering, paging, search, sort: `raw/workbook/_workbook_filter_paging_search_sort.md`",
    "- Metadata and `meta` objects: `raw/workbook/_workbook_meta.md`",
    "- `expand`: `raw/workbook/_workbook_expand.md`",
    "- Attributes CRUD: `raw/workbook/_workbook_attributes_crud.md`",
    "- Stock and assortment: `raw/dictionaries/_assortment.md`, `raw/reports/_report_stock.md`, `raw/workbook/_workbook_stock.md`",
    "",
    "## High-value Entity Docs",
    "- Products: `raw/dictionaries/_product.md`, variants: `raw/dictionaries/_variant.md`, folders: `raw/dictionaries/_productFolder.md`",
    "- Counterparties: `raw/dictionaries/_counterparty.md`",
    "- Organizations: `raw/dictionaries/_organization.md`",
    "- Stores: `raw/dictionaries/_store.md`",
    "- Customer orders: `raw/documents/_customerOrder.md`",
    "- Demands/shipments: `raw/documents/_demand.md`",
    "- Supplies: `raw/documents/_supply.md`",
    "- Moves: `raw/documents/_move.md`",
    "- Invoices: `raw/documents/_invoice_in.md`, `raw/documents/_invoice_out.md`",
    "- Payments: `raw/documents/_payment_in.md`, `raw/documents/_payment_out.md`",
    "",
    "## Source Excerpts",
  ];

  for (const filePath of wanted) {
    const entry = entries.find((item) => item.filePath === filePath);
    const markdown = docs.get(filePath);
    if (!entry || !markdown) continue;
    const excerpt = markdown
      .split("\n")
      .filter((line) => /^#{1,4}\s|`Authorization`|Bearer|Basic Auth|ошиб|огранич|лимит|async|Асинхрон/.test(line))
      .slice(0, 35)
      .join("\n");
    lines.push("", `### ${entry.title}`, `Source: \`raw/${filePath}\``, "", excerpt || "See source file.");
  }

  return lines.join("\n");
}

async function main() {
  await rm(RAW_DIR, { recursive: true, force: true });
  await mkdir(RAW_DIR, { recursive: true });

  const html = await fetchText(DOC_URL);
  const scriptNames = [...html.matchAll(/src="([^"]+\.js)"/g)].map((match) => match[1]);
  const runtimeName = scriptNames.find((name) => name.startsWith("main-b4a751c6"));
  if (!runtimeName) {
    throw new Error("Could not locate webpack runtime script");
  }

  const runtimeJs = await fetchText(new URL(runtimeName, DOC_URL).href);
  const chunks = extractChunkMaps(runtimeJs);
  const entries = [];
  const docs = new Map();

  for (const chunk of chunks) {
    const url = new URL(`${chunk.name}.${chunk.hash}.js`, DOC_URL).href;
    const js = await fetchText(url);
    const markdown = decodeMarkdownFromChunk(js, chunk.name);
    const filePath = chunkNameToDocPath(chunk.name);
    const outPath = path.join(RAW_DIR, filePath);
    await mkdir(path.dirname(outPath), { recursive: true });
    await writeFile(outPath, markdown, "utf8");
    docs.set(filePath, markdown);
    entries.push({
      filePath,
      category: categoryFor(filePath),
      title: getTitle(markdown, filePath),
      endpoints: endpointHints(markdown),
    });
  }

  await writeFile(path.join(REF_DIR, "api-index.md"), makeIndex(entries), "utf8");
  await writeFile(path.join(REF_DIR, "quick-reference.md"), makeQuickReference(entries, docs), "utf8");

  const manifest = {
    source: DOC_URL,
    generatedAt: new Date().toISOString(),
    documents: entries.length,
    categories: Object.fromEntries(
      [...new Set(entries.map((entry) => entry.category))]
        .sort()
        .map((category) => [category, entries.filter((entry) => entry.category === category).length]),
    ),
  };
  await writeFile(path.join(REF_DIR, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(`Downloaded ${entries.length} markdown documents into ${RAW_DIR}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
