import { useEffect, useRef, useState } from 'react';
import '../styles/note-dialog.css';

const MAX_NOTE = 500;

// Ventanita para ver la nota entera de un lead.
// editable: el comercial la puede cambiar y guardar (Mis leads); si no, solo se lee (Equipo).
// Usa <dialog> del navegador: se cierra con Esc y no deja tocar lo de detrás mientras está abierta.
export default function NoteDialog({ title, subtitle, note, editable = false, onSave, onClose }) {
  const dialogRef = useRef(null);
  const textRef = useRef(null);
  const [text, setText] = useState(note || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Al abrir: si se puede editar, el cursor va al final de la nota para seguir escribiendo
  useEffect(() => {
    dialogRef.current?.showModal();
    const textarea = textRef.current;
    if (textarea) {
      textarea.focus();
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    }
  }, []);

  // Pulsar fuera de la caja (en el fondo oscuro) también la cierra
  function handleClick(event) {
    if (event.target === dialogRef.current) onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(text);
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="note-dialog"
      aria-labelledby="note-dialog-title"
      onClose={onClose}
      onClick={handleClick}
    >
      <div className="note-dialog-box">
        <header className="note-dialog-head">
          <div>
            <p className="eyebrow">Nota</p>
            <h2 id="note-dialog-title">{title}</h2>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          <button type="button" className="note-dialog-close" aria-label="Cerrar" onClick={onClose}>
            ×
          </button>
        </header>

        {editable ? (
          <form onSubmit={handleSubmit}>
            <label htmlFor="note-dialog-text" className="note-dialog-label">
              Tu nota sobre esta empresa
            </label>
            <textarea
              id="note-dialog-text"
              ref={textRef}
              className="note-dialog-text"
              value={text}
              maxLength={MAX_NOTE}
              rows={8}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="note-dialog-foot">
              <span className="muted">
                {text.length} / {MAX_NOTE}
              </span>
              <button type="button" className="btn" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
            {error && (
              <p role="alert" className="search-error">
                {error}
              </p>
            )}
          </form>
        ) : (
          <p className="note-dialog-read">{note || 'Sin nota.'}</p>
        )}
      </div>
    </dialog>
  );
}
