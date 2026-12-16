import { useState } from 'react';
import { addSalesperson } from '../services/api';

const MIN_PASSWORD = 10;

// Formulario del jefe para dar de alta a un comercial (el back siempre lo crea como "comercial")
export default function AddSalespersonForm({ onAdded }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setDone('');
    if (password.length < MIN_PASSWORD) {
      setError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`);
      return;
    }

    setSaving(true);
    try {
      const user = await addSalesperson(name.trim(), email.trim(), password);
      setDone(`${user.name} ya puede entrar con su email y esa contraseña.`);
      setName('');
      setEmail('');
      setPassword('');
      onAdded(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="team-add" onSubmit={handleSubmit}>
      <h2 className="eyebrow">Añadir comercial</h2>
      <div className="team-add-fields">
        <label>
          Nombre
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
        </label>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} required />
        </label>
        <label>
          Contraseña inicial
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={MIN_PASSWORD}
            maxLength={200}
            required
          />
        </label>
        <button type="submit" className="btn btn--azure team-add-btn" disabled={saving}>
          {saving ? 'Añadiendo...' : 'Añadir'}
        </button>
      </div>
      {error && <p role="alert" className="search-error">{error}</p>}
      {done && <p role="status" className="team-add-ok">{done}</p>}
    </form>
  );
}
