---
name: moysklad-remap-api
description: Work with the MoySklad JSON API / Remap 1.2 documentation. Use when implementing or debugging integrations with MoySklad endpoints, generating API clients, writing curl/fetch examples, mapping documents or dictionaries such as products, counterparties, customer orders, demands, supplies, stock reports, webhooks, custom attributes, pagination, filtering, expand, authentication, errors, rate limits, or any task that needs exact Remap API fields, payloads, endpoints, or constraints.
---

# MoySklad Remap API

## Overview

Use this skill to answer MoySklad Remap API questions from local Markdown documentation instead of guessing endpoint details. Load only the smallest reference file needed for the user's task.

## Workflow

1. Read `references/quick-reference.md` for shared API rules, common files, and recurring patterns.
2. Read `references/api-index.md` to locate the exact raw documentation file for the entity, document, report, or workbook feature.
3. Read the selected `references/raw/...` file before writing endpoint-specific code, payloads, filters, or explanations.
4. When the user asks for implementation, produce code that uses exact endpoint paths, required fields, `meta` references, pagination, and error handling from the docs.
5. If credentials or live account data are needed, ask the user for environment variable names or show commands with placeholders. Never invent account ids, organization ids, or entity hrefs.

## Reference Selection

- General auth, token, content type, API base behavior: `references/raw/_general.md`
- Errors and response diagnostics: `references/raw/_errors.md`
- Restrictions and limits: `references/raw/_restrictions.md`, `references/raw/rate-limits.md`
- Pagination, filtering, search, sorting: `references/raw/workbook/_workbook_filter_paging_search_sort.md`
- `meta`, links, and references: `references/raw/workbook/_workbook_meta.md`
- `expand`: `references/raw/workbook/_workbook_expand.md`
- Custom attributes: `references/raw/workbook/_workbook_attributes_crud.md`
- Products, variants, bundles, services, assortment: files under `references/raw/dictionaries/`
- Orders, shipments, invoices, payments, supplies, moves, returns: files under `references/raw/documents/`
- Stock, sales, money, P&L and other analytics: files under `references/raw/reports/`
- Webhooks and notifications: `references/raw/dictionaries/_webhook.md`, `references/raw/notification/`

## Implementation Rules

- Use `https://api.moysklad.ru/api/remap/1.2/` as the API base unless the selected raw doc states otherwise.
- Prefer `Authorization: Bearer <Access-Token>` for examples. Use Basic Auth only when the task specifically asks for it.
- Include `Content-Type: application/json` for JSON writes.
- Preserve MoySklad `meta` objects and use documented `href` references for relations.
- Verify required fields and immutable/read-only fields in the selected raw doc before constructing `POST` or `PUT` payloads.
- For list endpoints, handle `rows`, `limit`, `offset`, and paging links according to the workbook docs.
- For filters/search/sort, copy the exact parameter names and encoding style from the relevant workbook and endpoint docs.
- For stock/report tasks, read both the report file and any linked workbook stock guidance before coding.
- Mention assumptions explicitly when the docs require account-specific metadata, custom attributes, states, stores, organizations, or price types.

## Updating The Bundled Docs

Run:

```bash
node scripts/update_docs.mjs
```

This downloads the current Remap 1.2 documentation chunks from `https://dev.moysklad.ru/doc/api/remap/1.2/`, writes raw Markdown files to `references/raw/`, and regenerates `references/api-index.md`, `references/quick-reference.md`, and `references/manifest.json`.

## Resources

- `references/quick-reference.md` - compact orientation for common API behavior.
- `references/api-index.md` - generated map from domain areas to raw documentation files.
- `references/raw/` - generated source Markdown, split like the official docs.
- `scripts/update_docs.mjs` - updater for refreshing local docs from the official Remap 1.2 site.
