import { cleanDomain } from '../services/domain.service.js';
import { findCompanyByDomain } from '../services/companies.service.js';
import {
  LEAD_STATUSES,
  getLeadsByUser,
  createLead,
  updateLead,
  deleteLead,
  getTeamLeads,
  getOwners,
  ownerView,
} from '../services/leads.service.js';
import { httpError } from '../utils/httpError.js';
import { onlyFields, parsePage } from '../utils/validate.js';

const LEAD_ID = /^\d{1,9}$/;
const MAX_NOTE = 500;

function parseLeadId(raw) {
  if (!LEAD_ID.test(raw)) {
    throw httpError(400, 'Lead no válido');
  }
  return Number(raw);
}

function parseNote(note) {
  if (note === undefined) return undefined;
  if (typeof note !== 'string' || note.length > MAX_NOTE) {
    throw httpError(400, `La nota debe ser un texto de ${MAX_NOTE} caracteres como máximo`);
  }
  return note.trim();
}

// Añade a cada lead los datos de su empresa (del mock / API de Data)
async function withCompany(lead) {
  const company = await findCompanyByDomain(lead.domain);
  return {
    ...lead,
    company: company && {
      name: company.name,
      purchase_probability: company.purchase_probability,
      recommended_plan: company.recommended_plan,
      expected_value_eur: company.expected_value_eur,
      is_target: company.is_target,
    },
  };
}

// GET /api/leads  → mis leads
export async function listMyLeads(req, res) {
  const leads = await getLeadsByUser(req.user.id, parsePage(req.query));
  res.json(await Promise.all(leads.map(withCompany)));
}

// POST /api/leads  { domain, note? }
export async function addLead(req, res) {
  const body = onlyFields(req.body, ['domain', 'note']);
  const domain = cleanDomain(body.domain);
  if (!domain) {
    throw httpError(400, 'Dominio no válido');
  }
  if (!(await findCompanyByDomain(domain))) {
    throw httpError(404, 'Empresa no encontrada');
  }

  const lead = await createLead(req.user.id, domain, parseNote(body.note) ?? '');
  if (!lead) {
    const owner = (await getOwners([domain])).get(domain);
    if (owner && owner.userId !== req.user.id) {
      throw httpError(409, `Esta empresa ya la lleva ${owner.name}`);
    }
    throw httpError(409, 'Esta empresa ya está en tus leads');
  }
  res.status(201).json(await withCompany(lead));
}

// GET /api/companies/:domain/owner  → quién lleva la empresa (con sesión)
export async function getCompanyOwner(req, res) {
  const domain = cleanDomain(req.params.domain);
  if (!domain) {
    throw httpError(400, 'Dominio no válido');
  }
  const owner = (await getOwners([domain])).get(domain);
  res.json({ owner: ownerView(owner, req.user.id) });
}

// PATCH /api/leads/:id  { status?, note? }
export async function editLead(req, res) {
  const id = parseLeadId(req.params.id);
  const body = onlyFields(req.body, ['status', 'note']);
  const { status } = body;
  if (status !== undefined && !LEAD_STATUSES.includes(status)) {
    throw httpError(400, `Estado no válido. Usa: ${LEAD_STATUSES.join(', ')}`);
  }
  const note = parseNote(body.note);
  if (status === undefined && note === undefined) {
    throw httpError(400, 'No hay nada que cambiar');
  }

  const lead = await updateLead(req.user.id, id, { status, note });
  if (!lead) {
    throw httpError(404, 'Lead no encontrado');
  }
  res.json(await withCompany(lead));
}

// DELETE /api/leads/:id
export async function removeLead(req, res) {
  const id = parseLeadId(req.params.id);
  if (!(await deleteLead(req.user.id, id))) {
    throw httpError(404, 'Lead no encontrado');
  }
  res.status(204).end();
}

// GET /api/team/leads  → solo jefe: los leads de todo el equipo
export async function listTeamLeads(req, res) {
  const leads = await getTeamLeads(parsePage(req.query));
  res.json(await Promise.all(leads.map(withCompany)));
}
