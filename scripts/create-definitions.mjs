#!/usr/bin/env node
/**
 * Creates the `specs.*` product metafield definitions on a store,
 * pinned and visible to the storefront, so the merchant gets proper
 * input fields in the product page of the admin.
 *
 *   SHOPIFY_STORE=my-store SHOPIFY_TOKEN=shpat_xxx node scripts/create-definitions.mjs
 *   ...add --dry-run to only print what would be created.
 *
 * Needs an Admin API token with `write_products` (custom app).
 * Safe to run twice: existing definitions are skipped, not overwritten.
 */
import { readFile } from 'node:fs/promises';

const STORE = process.env.SHOPIFY_STORE;
const TOKEN = process.env.SHOPIFY_TOKEN;
const API_VERSION = process.env.SHOPIFY_API_VERSION || '2025-01';
const DRY = process.argv.includes('--dry-run');
const NAMESPACE = 'specs';

if (!DRY && (!STORE || !TOKEN)) {
  console.error('Set SHOPIFY_STORE and SHOPIFY_TOKEN (or use --dry-run).');
  process.exit(1);
}

const endpoint = `https://${STORE}.myshopify.com/admin/api/${API_VERSION}/graphql.json`;

async function gql(query, variables) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN },
    body: JSON.stringify({ query, variables }),
  });
  if (res.status === 429) {
    await new Promise(r => setTimeout(r, 2000));
    return gql(query, variables);
  }
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

const EXISTING = `#graphql
  query { metafieldDefinitions(first: 100, ownerType: PRODUCT, namespace: "${NAMESPACE}") { nodes { key } } }`;

const CREATE = `#graphql
  mutation Create($definition: MetafieldDefinitionInput!) {
    metafieldDefinitionCreate(definition: $definition) {
      createdDefinition { id key }
      userErrors { field message code }
    }
  }`;

const defs = JSON.parse(await readFile(new URL('../definitions/specs.metafields.json', import.meta.url), 'utf8'));

const existing = DRY ? new Set() : new Set((await gql(EXISTING)).metafieldDefinitions.nodes.map(n => n.key));

let created = 0, skipped = 0;
for (const d of defs) {
  if (existing.has(d.key)) { console.log(`skip    ${NAMESPACE}.${d.key} (exists)`); skipped++; continue; }
  const definition = {
    namespace: NAMESPACE,
    key: d.key,
    name: d.name,
    description: d.description,
    type: d.type,
    ownerType: 'PRODUCT',
    pin: true,
    access: { storefront: 'PUBLIC_READ' },
  };
  if (DRY) { console.log(`create  ${NAMESPACE}.${d.key}  [${d.type}]`); created++; continue; }
  const { metafieldDefinitionCreate: r } = await gql(CREATE, { definition });
  if (r.userErrors.length) console.warn(`error   ${d.key}:`, r.userErrors.map(e => e.message).join('; '));
  else { console.log(`created ${NAMESPACE}.${d.key}`); created++; }
}
console.log(`\nDone — ${created} created, ${skipped} skipped${DRY ? ' (dry run)' : ''}.`);
