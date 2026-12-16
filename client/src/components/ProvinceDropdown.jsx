import { useEffect, useRef, useState } from 'react';

// Selector de provincia.
// - En el ordenador: lista propia con el estilo de la app (el desplegable nativo de Windows no se puede pintar).
// - En el móvil: el desplegable nativo, que abre la lista del sistema y es lo más cómodo con el dedo.
export default function ProvinceDropdown({ options, current, onSelect }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const buttonRef = useRef(null);
  const label = current ? 'Cambiar provincia' : 'Seleccionar provincia';

  // Cerrar al hacer clic fuera
  useEffect(() => {
    if (!open) return undefined;
    function handleClick(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  // La opción marcada siempre a la vista dentro de la lista
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  function openList() {
    const index = options.findIndex((p) => p.code === current?.code);
    setActive(index >= 0 ? index : 0);
    setOpen(true);
    // El foco pasa a la lista para poder moverse con el teclado
    requestAnimationFrame(() => listRef.current?.focus());
  }

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function choose(province) {
    if (province.code !== current?.code) onSelect(province);
    close();
  }

  function handleListKey(event) {
    const last = options.length - 1;
    const moves = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: last,
      PageDown: Math.min(active + 8, last),
      PageUp: Math.max(active - 8, 0),
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(options[active]);
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      close();
    } else if (/^\p{L}$/u.test(event.key)) {
      // Escribir una letra salta a la primera provincia que empieza por ella
      const letter = event.key.toLocaleLowerCase('es');
      const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es');
      const next = options.findIndex((p, i) => i > active && plain(p.name).startsWith(letter));
      const first = options.findIndex((p) => plain(p.name).startsWith(letter));
      const found = next >= 0 ? next : first;
      if (found >= 0) setActive(found);
    }
  }

  function handleNativePick(event) {
    const picked = options.find((p) => p.code === event.target.value);
    if (picked) onSelect(picked);
  }

  return (
    <div className="province-picker" ref={rootRef}>
      {/* Ordenador */}
      <button
        ref={buttonRef}
        type="button"
        className="province-select province-select--custom"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            openList();
          }
        }}
      >
        {label}
      </button>

      {open && (
        <ul
          ref={listRef}
          className="province-menu"
          role="listbox"
          tabIndex={-1}
          aria-label="Provincias"
          aria-activedescendant={`province-option-${options[active]?.code}`}
          onKeyDown={handleListKey}
        >
          {options.map((p, i) => {
            const selected = p.code === current?.code;
            return (
              <li
                key={p.code}
                id={`province-option-${p.code}`}
                role="option"
                aria-selected={selected}
                className={`province-option${i === active ? ' is-active' : ''}${selected ? ' is-selected' : ''}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(p)}
              >
                {p.name}
                {selected && <span className="province-option-check" aria-hidden="true">✓</span>}
              </li>
            );
          })}
        </ul>
      )}

      {/* Móvil */}
      <select
        className="province-select province-select--native"
        value=""
        onChange={handleNativePick}
        aria-label="Elegir provincia"
      >
        <option value="" disabled>
          {label}
        </option>
        {options.map((p) => (
          <option key={p.code} value={p.code} disabled={p.code === current?.code}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  );
}
