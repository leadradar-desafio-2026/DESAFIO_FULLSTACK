/* Script de una sola vez: convierte el CSV de empresas de Data al formato
del mock y las añade a mock/companies.json (sin borrar las que ya hay).
Uso, desde server/:  node scripts/csv-a-json.js ../notas-privadas/empresas.csv */
import { readFile, writeFile } from 'node:fs/promises';
import { parse } from 'csv-parse/sync';

const MOCK_FILE = new URL('../mock/companies.json', import.meta.url);

const csvPath = process.argv[2];
if (!csvPath) {
  console.error('Falta la ruta del CSV. Uso: node scripts/csv-a-json.js <ruta.csv>');
  process.exit(1);
}

// Cada fila del CSV llega como objeto con todo en texto: { employees: '220', ... }
const rows = parse(await readFile(csvPath, 'utf8'), {
  columns: true, // la primera fila da los nombres de los campos
  skip_empty_lines: true,
});

function toNumber(value, field, domain) {
  const number = Number(value);
  if (value === '' || Number.isNaN(number)) {
    throw new Error(`${domain}: "${field}" no es un número ("${value}")`);
  }
  return number;
}

function toBoolean(value, field, domain) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error(`${domain}: "${field}" no es true/false ("${value}")`);
}

function toCompany(row) {
  const { domain } = row;
  return {
    ...row,
    province_code: row.province_code.padStart(2, '0'), // "8" → "08"
    employees: toNumber(row.employees, 'employees', domain),
    has_security_team: toBoolean(row.has_security_team, 'has_security_team', domain),
    is_synthetic: toBoolean(row.is_synthetic, 'is_synthetic', domain),
    competitor: row.competitor || null, // '' → null
    is_target: toBoolean(row.is_target, 'is_target', domain),
    purchase_probability: toNumber(row.purchase_probability, 'purchase_probability', domain),
    arr_potential_eur: toNumber(row.arr_potential_eur, 'arr_potential_eur', domain),
    expected_value_eur: toNumber(row.expected_value_eur, 'expected_value_eur', domain),
    top_reasons: JSON.parse(row.top_reasons), // '["a", "b"]' → ['a', 'b']
  };
}

const fromCsv = rows.map(toCompany);

// Las del mock se quedan. Si el script ya se ejecutó antes, quitamos las del
// CSV que ya estaban para no duplicarlas al volver a ejecutarlo.
const csvDomains = new Set(fromCsv.map((company) => company.domain));
const current = JSON.parse(await readFile(MOCK_FILE, 'utf8'));
const kept = current.filter((company) => !csvDomains.has(company.domain));
const all = [...kept, ...fromCsv];

// Comprobación de dominios repetidos: si hay alguno, no se escribe nada
const seen = new Set();
const repeated = [];
for (const company of all) {
  if (seen.has(company.domain)) {
    repeated.push(company);
  } else {
    seen.add(company.domain);
  }
}
if (repeated.length > 0) {
  console.error('Dominios repetidos:', repeated.map((company) => company.domain));
  process.exit(1);
}

await writeFile(MOCK_FILE, JSON.stringify(all, null, 2) + '\n');
console.log(`${kept.length} del mock + ${fromCsv.length} del CSV = ${all.length} empresas`);
