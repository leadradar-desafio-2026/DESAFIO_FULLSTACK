<div align="center">

# 📡 LeadRadar

**Encuentra pymes españolas con Microsoft 365, descubre qué venderles y dónde están.**

Proyecto del Desafío de Tripulaciones de The Bridge (2026) para Hornetsecurity.

[![Tests](https://github.com/leadradar-desafio-2026/DESAFIO_FULLSTACK/actions/workflows/tests.yml/badge.svg?branch=develop)](https://github.com/leadradar-desafio-2026/DESAFIO_FULLSTACK/actions/workflows/tests.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)

**[🚀 Ver la demo](https://leadradar-peach-six.vercel.app)**

</div>

## Índice

- [El problema y la solución](#el-problema-y-la-solución)
- [Funcionalidades](#funcionalidades)
- [Arquitectura](#arquitectura)
- [Stack](#stack)
- [Arrancar en local](#arrancar-en-local)
- [Datos de empresas](#datos-de-empresas)
- [API](#api)
- [Seguridad](#seguridad)
- [Tests y CI](#tests-y-ci)
- [Estructura de carpetas](#estructura-de-carpetas)
- [Equipo](#equipo)

## El problema y la solución

**El problema.** Los comerciales de Hornetsecurity venden seguridad para Microsoft 365, pero no saben
qué pymes españolas lo usan ni cuáles tienen más papeletas de comprar. Acaban buscando a ciegas.

**La solución.** LeadRadar cruza los datos de las empresas con el modelo del equipo de Data. De cada pyme
te dice **si es objetivo**, **qué probabilidad tiene de comprar**, **qué plan recomendarle** y **por qué**.
El **mapa de calor** enseña en qué provincias se concentra el valor esperado, para decidir por dónde empezar.

> Trabajo conjunto de los equipos de **Full Stack**, **Data** y **Ciberseguridad**.

## Funcionalidades

- 🔍 **Analizar una empresa por su dominio**: si es objetivo, probabilidad de compra, plan recomendado,
  motivos y un consejo de venta.
- 🗺️ **Mapa de calor de España**: empresas objetivo y valor esperado por provincia, con el top 5 de cada una.
- 📋 **Ver todas las empresas de una provincia**: con filtros (sector, plan, probabilidad), orden y páginas.
- 🔐 **Login** con sesión segura en cookie y dos roles: *comercial* y *jefe*.
- ⭐ **Mis leads**: guardar empresas, marcar su estado (pendiente, llamado, interesado, descartado),
  añadir notas (se leen enteras en una ventana) y **exportarlas a CSV** para abrirlas en Excel.
- 🤝 **Quién lleva cada empresa**: la ficha, el top 5 y las listas avisan si ya la lleva otro comercial,
  así dos comerciales no persiguen el mismo lead.
- 👔 **Vista del jefe**: los leads de todo el equipo, estadísticas por comercial, CSV del equipo con filtros
  y alta de nuevos comerciales.
- 📱 **Mobile first**: pensada para usarse también desde el móvil (en el móvil, la provincia se elige en un selector).
- ⏳ **Carga clara**: mientras llegan los datos se ve la forma de la pantalla (skeleton), nunca una pantalla vacía.
- 🏢 **Empresas de la API de Data**, con un mock de 5000 empresas como plan B si la API no responde.

## Arquitectura

```mermaid
flowchart LR
    U([👤 Comercial / Jefe]) --> F

    subgraph Vercel
        F[Front<br/>React + Vite]
    end

    subgraph Render
        B[Back<br/>Node + Express]
        DB[(PostgreSQL<br/>usuarios · leads · sesiones)]
    end

    F -- "/api (rewrite de Vercel)" --> B
    B --> DB
    B --> M[Empresas<br/>mock JSON / API de Data]
```

- El front siempre llama a `/api` en su misma web. Vercel reenvía esas peticiones al back de Render
  (`client/vercel.json`) y en local lo hace el proxy de Vite (`client/vite.config.js`). Así la cookie de sesión
  es del mismo sitio y no hace falta abrir CORS a todo.
- Los datos de las empresas se leen en un único archivo (`server/services/companies.service.js`):
  pide las empresas a la API de Data y, si no responde, usa el mock. El resto del back no sabe de dónde vienen.
- Un GitHub Action (`keep-alive.yml`) llama cada 10 min al back y a la API de Data para que Render
  no los duerma (en el plan gratis se duermen tras 15 min y tardan ~50 s en despertar).

## Stack

| Parte | Tecnología | Por qué |
|---|---|---|
| Front | React 19 + Vite | SPA rápida de desarrollar; Vite arranca al instante y hace de proxy en local |
| Mapa | d3-geo + TopoJSON (es-atlas) | Mapa de provincias en SVG sin depender de servicios de mapas externos |
| Back | Node 22 + Express 5 | Mismo lenguaje que el front; Express 5 captura solo los errores de las funciones `async` |
| Base de datos | PostgreSQL (`pg`) | Relaciones claras usuario → leads y restricciones (`CHECK`, `UNIQUE`) en la propia base |
| Seguridad | helmet, express-rate-limit, bcryptjs | Cabeceras seguras, límite de intentos y contraseñas con hash |
| Tests | Vitest + Supertest + pg-mem | Prueban la API de verdad sin abrir puertos ni necesitar un Postgres |
| CI | GitHub Actions | Tests, build y `npm audit` en cada PR |
| Despliegue | Vercel (front) · Render (back + BD) | Gratis y con despliegue automático desde GitHub |

## Arrancar en local

**Requisitos:** Node 22 y un PostgreSQL (por ejemplo en Docker).

**1. Back**

```bash
cd server
cp .env.example .env     # y rellénalo (ver tabla)
npm install
npm run db:setup         # crea las tablas y los usuarios de la demo
npm run db:demo          # opcional: 15 comerciales de demo con sus leads
npm run dev              # http://localhost:3000/api/health
```

| Variable | Para qué |
|---|---|
| `PORT` | Puerto del back (3000) |
| `CORS_ORIGIN` | Webs que pueden llamar al back (en local `http://localhost:5173`) |
| `TRUST_PROXY` | Proxies delante del back: 1 = solo Render, 2 = Vercel + Render |
| `DATABASE_URL` | Conexión a PostgreSQL, p. ej. `postgresql://postgres:CONTRASEÑA@localhost:5432/leadradar` |
| `DATABASE_SSL` | `true` solo si la base lo pide (la URL externa de Render) |
| `DEMO_PASSWORD` | Contraseña de los usuarios de la demo (mínimo 10 caracteres) |
| `DATA_API_URL` / `DATA_API_KEY` | API de Data. Si faltan, el back usa el mock (ver [Datos de empresas](#datos-de-empresas)) |

> ⚠️ No ejecutes `npm run db:setup` contra la base de datos de producción: cambia las contraseñas de la demo.
> `npm run db:demo` se puede lanzar varias veces: solo rehace los leads de sus 15 comerciales.

**2. Front**

```bash
cd client
cp .env.example .env     # API_PROXY: a qué back manda Vite las llamadas a /api
npm install
npm run dev              # http://localhost:5173
```

Por defecto el front usa el back local. Para probarlo contra el de Render:
`API_PROXY=https://leadradar-api-s0z3.onrender.com`.

## Datos de empresas

- Los datos vienen de la API del equipo de Data (`/v1/companies`, cabecera `X-API-Key`).
- Variables: `DATA_API_URL` y `DATA_API_KEY`. En producción están en Render → Environment.
  La clave nunca se sube al repo: en `.env.example` está vacía.
- Si no se ponen, o la API falla, el back usa `server/mock/companies.json` (mismos datos).
- Para comprobar el origen: `GET /api/health` → `"data": "api"` o `"mock"`
  (`"sin cargar"` si todavía nadie ha pedido empresas).

## API

Todas las rutas empiezan por `/api` y responden JSON. Los errores llegan como `{ "error": "mensaje" }`.

| Método | Ruta | Acceso | Qué hace |
|---|---|---|---|
| GET | `/health` | Público | Comprueba que el back está vivo y de dónde salen los datos (`api` o `mock`) |
| GET | `/companies/:domain` | Público | Ficha de una empresa |
| GET | `/companies` | Sesión | Listado con filtros y páginas (ver abajo) |
| GET | `/companies/:domain/owner` | Sesión | Qué comercial lleva la empresa (o `null` si está libre) |
| GET | `/provinces` | Público | Empresas objetivo y valor esperado por provincia |
| GET | `/provinces/:code/companies` | Público | Top 5 de una provincia |
| POST | `/auth/login` | Público | Inicia sesión (deja la cookie) |
| POST | `/auth/logout` | Público | Cierra la sesión |
| GET | `/auth/me` | Sesión | Usuario conectado |
| GET | `/leads` | Sesión | Mis leads |
| POST | `/leads` | Sesión | Guardar una empresa como lead |
| PATCH | `/leads/:id` | Sesión | Cambiar estado o nota |
| DELETE | `/leads/:id` | Sesión | Borrar un lead |
| GET | `/team/leads` | Jefe | Leads de todo el equipo |
| GET | `/team/users` | Jefe | Comerciales del equipo |
| POST | `/team/users` | Jefe | Dar de alta un comercial |

**Listado de empresas** (requiere sesión) — `GET /api/companies?province=28&sector=&plan=&minProb=0.5&sort=expected_value&limit=20&offset=0`

| Parámetro | Valores | Por defecto |
|---|---|---|
| `province` | Código INE de 2 cifras | Todas |
| `sector` | `alimentacion`, `construccion`, `despacho_profesional`, `educacion`, `hosteleria`, `industria`, `logistica`, `retail`, `sanidad` | Todos |
| `plan` | `plan_1_business`, `plan_2_enterprise`, `plan_3_enterprise_backup`, `plan_4_compliance_awareness` | Todos |
| `minProb` | De 0 a 1 | 0 |
| `sort` | `expected_value`, `purchase_probability`, `employees` (de mayor a menor) | `expected_value` |
| `limit` | 20, 50 o 100 | 20 |
| `offset` | Entero desde 0 | 0 |

Devuelve `{ total, items }`. Un parámetro desconocido, repetido o con un valor no válido → `400`.

## Seguridad

Aplicamos los criterios de revisión del equipo de Ciberseguridad, que revisa todas las PR a `main`:

- **Sesión en cookie `__Host-sid`** `HttpOnly`, `Secure` y `SameSite=Lax`: el JavaScript del front no puede leerla.
  En la base de datos solo se guarda el **hash** del identificador de sesión, que caduca tras **30 min sin actividad** (y a las **8 h** como máximo).
- **Contraseñas con bcrypt**, nunca en claro.
- **Límite de intentos de login** por IP y por cuenta (5 fallos cada 15 min) y límite general de 100 peticiones/min.
- **Protección CSRF**: las peticiones que cambian datos solo se aceptan si su `Origin` es nuestra web.
- **Roles comprobados en el back**: el rol sale siempre de la base de datos, nunca de lo que manda el cliente.
- **Validación estricta de entradas**: campos o parámetros que no se esperan → `400`.
- **Cabeceras seguras con helmet**, `Cache-Control: no-store` en la API y errores sin detalles internos.
- **Exportar a CSV sin inyección de fórmulas** en Excel.
- **Registro de eventos de seguridad**: logins, logouts, accesos denegados, límites superados, altas de
  comerciales y errores del servidor. Una línea JSON por evento, sin contraseñas, cookies, tokens ni emails.
- **`npm audit` en el CI**, **Dependabot** para las dependencias y permisos mínimos en los GitHub Actions.

## Tests y CI

```bash
cd server
npm test
```

- **Vitest + Supertest**: llaman a la app de verdad sin arrancar el servidor ni abrir puertos.
- **pg-mem**: una base de datos PostgreSQL en memoria, para probar login y leads sin instalar nada.
- **API de Data**: tests de la conexión y de que el back pasa al mock si la API falla.
- Los tests comprueban la forma y las reglas (orden, filtros, códigos de error), **no cifras exactas**:
  así no se rompen cuando Data actualiza los datos.

En cada PR a `develop` o `main`, el GitHub Action (`.github/workflows/tests.yml`) pasa los tests del back,
comprueba que el front compila y revisa las dependencias con `npm audit`.
Aparte, `keep-alive.yml` mantiene despiertos el back y la API de Data (ver [Arquitectura](#arquitectura)).

## Estructura de carpetas

```
client/                 Front (React + Vite)
├── src/
│   ├── components/     Piezas de la interfaz (buscador, mapa, ficha de empresa…)
│   ├── pages/          Pantallas: mapa, mis leads, equipo, login
│   ├── services/api.js Todas las llamadas al back
│   ├── styles/         CSS por pantalla
│   └── utils/          Exportar a CSV
└── vercel.json         Reenvía /api al back de Render

server/                 Back (Node + Express)
├── routes/             Qué URLs existen
├── controllers/        Validan la petición y deciden la respuesta
├── services/           Lógica y acceso a datos
├── middlewares/        Sesión, roles, seguridad y errores
├── utils/              Validación, errores, cookie de sesión y registro de seguridad
├── db/                 Esquema SQL, preparación (db:setup) y equipo de demo (db:demo)
├── scripts/            Convierte el CSV de Data al mock
├── mock/               Empresas de Data (plan B)
└── test/               Tests con Vitest

.github/
├── workflows/          tests.yml (CI) y keep-alive.yml (ping a Render)
├── dependabot.yml      Avisa cada semana de dependencias por actualizar
└── CODEOWNERS          Ciberseguridad revisa las PR
```

## Equipo

Proyecto del **Desafío de Tripulaciones** de The Bridge, hecho por tres equipos:

| Equipo | Qué ha hecho |
|---|---|
| 💻 **Full Stack** | Web, API, base de datos y despliegue |
| 📊 **Data** | Datos de las empresas y modelo de probabilidad de compra |
| 🛡️ **Ciberseguridad** | Criterios de seguridad y revisión de las PR a `main` |

Participantes de fullstack:
- Leonardo Delgado Rodríguez
- Mariela Velasquez Canache
- Carlos Rodríguez Ruiz

