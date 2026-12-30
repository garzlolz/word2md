# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install                            # CLI and tests only; the web UI loads its libraries from CDN
npm run dev                            # Serve the web UI (file:// does not work with ES modules)
npm test
node --test test/notion.test.js        # Single test file
node run-convert.js path/to/file.docx  # CLI: .docx, .odt, .pdf
NOTION_TOKEN=... node run-convert.js "https://app.notion.com/p/..."
npm run gen-docx                       # Sample fixtures in the repo root; also gen-pdf, gen-test (ODT)
```

There is no build step or linter. Behind a TLS-intercepting proxy, run the CLI with `node --use-system-ca`.

## Architecture

A static, backend-free site (GitHub Pages) that converts documents to Markdown in the browser. `run-convert.js` reuses the same code in Node.

```text
components/ (DOM)  →  services/ (I/O, orchestration)  →  domain/ (parsing, no DOM UI or network)
```

`src/index.js` wires them together. Every source produces `{ fileName, baseName, markdown, images: [{ fileName, blob, objectUrl }] }`, and Markdown refers to images as `Pictures/<fileName>`.

- **DOCX** → Mammoth HTML → the HTML pipeline.
- **HTML / ZIP** → `notion-rules.js` rewrites the DOM → Turndown, with `table-converter.js` for tables. Fix structure in the DOM: Markdown written as text gets escaped by Turndown.
- **ODT** → recursive walk over `content.xml`.
- **PDF** → headings, lists and tables are inferred from text coordinates and font size.
- **Notion URL** → `notion.service.js` fetches the block tree from the official API → `notion-renderer.js`.

## Constraints

- Domain parsers run in both browser and Node: libraries are CDN globals in the browser and injected through `options` in Node.
- Converted documents are untrusted. Escape everything written to `innerHTML`; in `markdown-render.util.js`, stash generated HTML so later rules cannot rewrite its attributes.
- Never persist the Notion token or send it anywhere but `api.notion.com`. Notion's internal `/api/v3` is blocked by Cloudflare and CORS.
- Add UI and error strings to both `src/i18n/locales/zh-TW.js` and `en.js`.
- Pin exact versions for CDN scripts in `index.html`.
