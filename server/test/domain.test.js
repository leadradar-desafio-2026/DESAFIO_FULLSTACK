// Tests de la limpieza y validación del dominio (services/domain.service.js)
import { describe, it, expect } from 'vitest';
import { cleanDomain } from '../services/domain.service.js';

describe('cleanDomain: limpia lo que pega el comercial', () => {
  it.each([
    ['talleres-norte.es', 'talleres-norte.es'],
    ['https://talleres-norte.es', 'talleres-norte.es'],
    ['http://www.talleres-norte.es/contacto', 'talleres-norte.es'],
    ['  WWW.Talleres-Norte.ES  ', 'talleres-norte.es'],
    ['talleres-norte.es:8080', 'talleres-norte.es'],
    ['talleres-norte.es?q=1#arriba', 'talleres-norte.es'],
    ['talleres-norte.es.', 'talleres-norte.es'],
  ])('"%s" → "%s"', (input, expected) => {
    expect(cleanDomain(input)).toBe(expected);
  });
});

describe('cleanDomain: rechaza lo que no es un dominio válido', () => {
  it.each([
    ['vacío', ''],
    ['sin punto', 'hola'],
    ['una IP', '192.168.1.1'],
    ['localhost', 'localhost'],
    ['red interna .local', 'impresora.local'],
    ['red interna .internal', 'api.internal'],
    ['con espacios dentro', 'talleres norte.es'],
    ['con caracteres raros', '<script>.es'],
    ['demasiado largo', 'a'.repeat(250) + '.es'],
  ])('%s', (_name, input) => {
    expect(cleanDomain(input)).toBeNull();
  });

  it('si no es texto devuelve null', () => {
    expect(cleanDomain(undefined)).toBeNull();
    expect(cleanDomain(123)).toBeNull();
  });
});
