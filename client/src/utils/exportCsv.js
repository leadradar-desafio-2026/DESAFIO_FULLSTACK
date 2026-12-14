// Convierte los leads en un CSV que Excel (en español) abre bien, y lo descarga.
// Sin librerías: lo genera el propio navegador.

const SEPARATOR = ';';

// Si una celda empieza por uno de estos, Excel la ejecutaría como fórmula
const DANGEROUS_START = /^[=+\-@\t\r]/;

// Prepara una celda: evita la inyección de fórmulas y escapa ;, comillas y saltos de línea
function cell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (DANGEROUS_START.test(text)) text = `'${text}`;
  if (/[";\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function leadsToCsv(leads) {
  const header = [
    'Empresa',
    'Dominio',
    'Estado',
    'Nota',
    'Probabilidad (%)',
    'Valor esperado (€)',
  ];

  const rows = leads.map((lead) => [
    lead.company?.name ?? lead.domain,
    lead.domain,
    lead.status,
    lead.note,
    Math.round((lead.company?.purchase_probability ?? 0) * 100),
    lead.company?.expected_value_eur ?? 0,
  ]);

  return [header, ...rows].map((row) => row.map(cell).join(SEPARATOR)).join('\r\n');
}

export function downloadCsv(filename, csv) {
  // \uFEFF (BOM) al principio: así Excel sabe que es UTF-8 y muestra bien los acentos
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}