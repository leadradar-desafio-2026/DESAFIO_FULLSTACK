-- Usuarios de la app: comerciales y jefes de comerciales
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('comercial', 'jefe')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Empresas que cada comercial se guarda para trabajarlas.
-- Une cada usuario con un dominio (los datos de la empresa vienen del mock / API de Data).
CREATE TABLE IF NOT EXISTS leads (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain     TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pendiente'
             CHECK (status IN ('pendiente', 'llamado', 'interesado', 'descartado')),
  note       TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, domain)
);

-- Sesiones abiertas. En la cookie va un identificador aleatorio; aquí solo guardamos su hash,
-- así ni robando la base de datos se pueden usar las sesiones.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash   TEXT PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at   TIMESTAMPTZ NOT NULL
);
