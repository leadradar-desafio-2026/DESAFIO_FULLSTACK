// Convierte los leads en un CSV que Excel (en español) abre bien, y lo descarga.
// Sin librerías: lo genera el propio navegador.

const SEPARATOR = ';';

// El estado como se ve en la app ("Llamado"), no como se guarda ("llamado")
const STATUS_LABEL = {
  pendiente: 'Pendiente',
  llamado: 'Llamado',
  interesado: 'Interesado',
  descartado: 'Descartado',
};

// Si una celda empieza por uno de estos, Excel la ejecutaría como fórmula
const DANGEROUS_START = /^[=+\-@\t\r]/;

// Prepara una celda: evita la inyección de fórmulas y escapa ;, comillas y saltos de línea
function cell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (DANGEROUS_START.test(text)) text = `'${text}`;
  if (/[";\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

// withSalesperson: añade al principio la columna "Comercial" (CSV del equipo, para la jefa)
export function leadsToCsv(leads, { withSalesperson = false } = {}) {
  const header = [
    ...(withSalesperson ? ['Comercial'] : []),
    'Empresa',
    'Dominio',
    'Estado',
    'Nota',
    'Probabilidad (%)',
    'Valor esperado (€)',
  ];

  const rows = leads.map((lead) => [
    ...(withSalesperson ? [lead.user?.name ?? ''] : []),
    lead.company?.name ?? lead.domain,
    lead.domain,
    STATUS_LABEL[lead.status] ?? lead.status,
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