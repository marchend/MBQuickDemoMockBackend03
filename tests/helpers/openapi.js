// openapi.js (test helper) — reads a node (an `example:` block, a schema
// property) straight out of the committed openapi.yaml so tests can compare
// the published contract against src/data/fixtures.js. The iOS client
// generates its types from openapi.yaml, so an example or a type annotation
// that drifts from the fixtures ships broken types; pinning the YAML itself
// is the only check that catches it.
//
// Deliberately NOT a general YAML parser and deliberately no new dependency:
// it understands exactly the subset openapi.yaml uses (nested mappings,
// sequences of mappings, inline flow sequences like `enum: [A, B]`,
// quoted/unquoted scalars, numbers).
// Anything outside that subset throws loudly rather than parsing to something
// plausible — a silent empty/partial parse would be a false green.
const fs = require('fs');
const path = require('path');

const OPENAPI_PATH = path.join(__dirname, '..', '..', 'openapi.yaml');

function readLines(file) {
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '' && !line.trim().startsWith('#'));
}

function indentOf(line) {
  return line.length - line.trimStart().length;
}

function baseIndentOf(lines) {
  return lines.reduce((min, line) => Math.min(min, indentOf(line)), Infinity);
}

function unquote(token) {
  const quoted =
    (token.startsWith('"') && token.endsWith('"')) ||
    (token.startsWith("'") && token.endsWith("'"));
  return quoted ? token.slice(1, -1) : token;
}

function splitKey(line) {
  const trimmed = line.trim();
  const colon = trimmed.indexOf(':');
  if (colon === -1) {
    throw new Error(`openapi.yaml: expected "key: value", got: ${line}`);
  }
  return {
    key: unquote(trimmed.slice(0, colon).trim()),
    value: trimmed.slice(colon + 1).trim(),
  };
}

function parseScalar(token) {
  if (token === 'true') return true;
  if (token === 'false') return false;
  if (token === 'null' || token === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(token)) return Number(token);
  if (token.startsWith('[') && token.endsWith(']')) {
    return parseFlowSequence(token);
  }
  return unquote(token);
}

// `[CHEQUING, SAVINGS]` → ['CHEQUING', 'SAVINGS']. Only the flat, one-line
// form openapi.yaml uses for `enum:` / `required:`; nothing nested.
function parseFlowSequence(token) {
  const inner = token.slice(1, -1).trim();
  if (inner === '') return [];
  if (inner.includes('[') || inner.includes('{')) {
    throw new Error(`openapi.yaml: nested flow sequence not supported: ${token}`);
  }
  return inner.split(',').map((item) => parseScalar(item.trim()));
}

// Returns the lines nested under `key` within `lines`, at that block's own
// base indentation. Throws if the key is absent or carries no nested block.
function childBlock(lines, key) {
  const base = baseIndentOf(lines);
  const start = lines.findIndex(
    (line) => indentOf(line) === base && splitKey(line).key === key
  );
  if (start === -1) {
    throw new Error(`openapi.yaml: key "${key}" not found`);
  }

  const body = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    if (indentOf(lines[i]) <= base) break;
    body.push(lines[i]);
  }
  if (body.length === 0) {
    throw new Error(`openapi.yaml: key "${key}" has no nested block`);
  }
  return body;
}

function parseBlock(lines) {
  const base = baseIndentOf(lines);
  const isSequence = lines.some(
    (line) => indentOf(line) === base && line.trim().startsWith('- ')
  );
  return isSequence ? parseSequence(lines, base) : parseMapping(lines, base);
}

function parseSequence(lines, base) {
  const items = [];
  lines.forEach((line) => {
    const startsItem = indentOf(line) === base && line.trim().startsWith('- ');
    if (startsItem) {
      // Re-indent "- key: value" to "  key: value" so the item body parses as
      // a plain mapping alongside its continuation lines.
      items.push([line.replace(/^(\s*)-\s/, '$1  ')]);
      return;
    }
    if (items.length === 0) {
      throw new Error(`openapi.yaml: sequence content before any item: ${line}`);
    }
    items[items.length - 1].push(line);
  });
  return items.map((itemLines) => parseBlock(itemLines));
}

function parseMapping(lines, base) {
  const result = {};
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (indentOf(line) !== base) {
      throw new Error(`openapi.yaml: unexpected indentation: ${line}`);
    }

    const { key, value } = splitKey(line);
    if (value !== '') {
      result[key] = parseScalar(value);
      // eslint-disable-next-line no-continue
      continue;
    }

    const body = [];
    while (i + 1 < lines.length && indentOf(lines[i + 1]) > base) {
      body.push(lines[i + 1]);
      i += 1;
    }
    if (body.length === 0) {
      throw new Error(`openapi.yaml: key "${key}" has no value and no block`);
    }
    result[key] = parseBlock(body);
  }
  return result;
}

// readNode(['paths', '/api/home', 'get', ...]) → the parsed value at that path.
function readNode(keys, file = OPENAPI_PATH) {
  let block = readLines(file);
  keys.forEach((key) => {
    block = childBlock(block, key);
  });
  return parseBlock(block);
}

const HOME_200_EXAMPLE = [
  'paths',
  '/api/home',
  'get',
  'responses',
  '200',
  'content',
  'application/json',
  'example',
];

const LOGIN_REQUEST_EXAMPLE = [
  'paths',
  '/api/login',
  'post',
  'requestBody',
  'content',
  'application/json',
  'example',
];

const LOGIN_200_EXAMPLE = [
  'paths',
  '/api/login',
  'post',
  'responses',
  '200',
  'content',
  'application/json',
  'example',
];

const HOME_200_SCHEMA = [
  'paths',
  '/api/home',
  'get',
  'responses',
  '200',
  'content',
  'application/json',
  'schema',
];

const CUSTOMER_SCHEMA = ['components', 'schemas', 'Customer'];
const ACCOUNT_SCHEMA = ['components', 'schemas', 'Account'];
const TRANSACTION_SCHEMA = ['components', 'schemas', 'Transaction'];

const ACCOUNT_PROPERTIES = [...ACCOUNT_SCHEMA, 'properties'];

const TRANSACTION_PROPERTIES = [...TRANSACTION_SCHEMA, 'properties'];

module.exports = {
  OPENAPI_PATH,
  readNode,
  // Same reader; kept under its original name for the example call sites.
  readExample: readNode,
  HOME_200_EXAMPLE,
  LOGIN_REQUEST_EXAMPLE,
  LOGIN_200_EXAMPLE,
  HOME_200_SCHEMA,
  CUSTOMER_SCHEMA,
  ACCOUNT_SCHEMA,
  TRANSACTION_SCHEMA,
  ACCOUNT_PROPERTIES,
  TRANSACTION_PROPERTIES,
};
