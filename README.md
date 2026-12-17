# Shopify Product Specs — Metafields Section

A reusable **Online Store 2.0 section** that turns product metafields into a clean specifications block, plus a **Node.js script** that creates the metafield definitions for you through the Admin GraphQL API.

![cover](docs/cover.png)

One template, every product: empty fields are hidden automatically, labels are translated (Arabic / English included), and values are translated per language with Shopify Translate & Adapt.

## What the merchant gets

- **Highlights**: ✓ list of selling points
- **Details table**: material, dimensions (L × W × H), weight, age range, origin, warranty, delivery time
- **In the box**: list of contents
- **Size guide**: rich text, collapsible
- Heading, accent colour and spacing editable in the theme editor

## Setup

### 1. Create the metafield definitions (once per store)

```bash
# preview
node scripts/create-definitions.mjs --dry-run

# create (custom app token with write_products)
SHOPIFY_STORE=my-store SHOPIFY_TOKEN=shpat_xxx node scripts/create-definitions.mjs
```

The script is **idempotent**: definitions that already exist are skipped, never overwritten. It retries on rate limits (HTTP 429).

```
created specs.highlights
created specs.material
skip    specs.weight (exists)
...
Done — 9 created, 1 skipped.
```

### 2. Add the section to the theme

Copy `sections/product-specs.liquid` and merge `locales/*.json`, then in the theme editor:
**Products → Default product → Add section → Product specifications**.

### 3. Fill the data

Admin → Products → (product) → *Metafields* — the fields appear pinned with proper inputs (list, weight, JSON, rich text).

## Definitions

| Key | Type |
|---|---|
| `specs.highlights` | list.single_line_text_field |
| `specs.material` | single_line_text_field |
| `specs.dimensions` | json `{"length":30,"width":20,"height":10,"unit":"cm"}` |
| `specs.weight` | weight |
| `specs.age_range` | single_line_text_field |
| `specs.origin` | single_line_text_field |
| `specs.warranty` | single_line_text_field |
| `specs.delivery_days` | single_line_text_field |
| `specs.in_the_box` | list.single_line_text_field |
| `specs.size_guide` | rich_text_field |

## Tech

Liquid · Online Store 2.0 sections · Metafields · Shopify Admin GraphQL API · Node.js 18+ (native `fetch`, ES modules)

---
Made by **Serine** — Shopify & full-stack developer.
