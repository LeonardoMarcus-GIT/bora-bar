// Peças compartilhadas da cobrança (Asaas + Supabase) usadas pelas funções
// api/billing-subscribe.js e api/asaas-webhook.js. O "_" no nome faz a Vercel
// não publicar este arquivo como endereço.
//
// Variáveis de ambiente (Vercel > Settings > Environment Variables), só no servidor:
//   ASAAS_API_KEY              chave da API do Asaas (sandbox ou produção)
//   ASAAS_ENV                  "production" para cobrar de verdade; qualquer outra coisa = sandbox
//   ASAAS_WEBHOOK_TOKEN        senha que o Asaas manda no cabeçalho asaas-access-token
//   SUPABASE_SERVICE_ROLE_KEY  chave secreta do Supabase (grava assinaturas e pagamentos)
//   VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY  as mesmas do site
import { createClient } from "@supabase/supabase-js";

export const MONTHLY_PRICE = 99.9;

export function asaasBaseUrl() {
  if (process.env.ASAAS_API_URL) return process.env.ASAAS_API_URL.replace(/\/$/, "");
  return process.env.ASAAS_ENV === "production"
    ? "https://api.asaas.com/v3"
    : "https://api-sandbox.asaas.com/v3";
}

export async function asaas(path, { method = "GET", body } = {}) {
  const response = await fetch(`${asaasBaseUrl()}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "BoraBar/1.0",
      access_token: process.env.ASAAS_API_KEY ?? ""
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = data?.errors?.map((item) => item.description).join(" ") || `Asaas ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.asaasErrors = data?.errors ?? [];
    throw error;
  }

  return data;
}

export function serviceClient() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Cliente com o login de quem chamou (respeita as regras RLS do banco).
export function userClient(authHeader) {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !authHeader) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } }
  });
}

export function readBody(request) {
  if (!request.body) return {};
  if (typeof request.body === "string") {
    try {
      return JSON.parse(request.body);
    } catch {
      return {};
    }
  }
  return request.body;
}

export function sendJson(response, statusCode, payload) {
  response.status(statusCode).json(payload);
}

export function onlyDigits(value) {
  return String(value ?? "").replace(/\D/g, "");
}

// Data de hoje em Brasília, AAAA-MM-DD.
export function todayInBrazil(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(date);
}

function cpfIsValid(cpf) {
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  for (const size of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < size; i += 1) sum += Number(cpf[i]) * (size + 1 - i);
    const digit = ((sum * 10) % 11) % 10;
    if (digit !== Number(cpf[size])) return false;
  }
  return true;
}

function cnpjIsValid(cnpj) {
  if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false;
  for (const size of [12, 13]) {
    const weights = size === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((total, weight, i) => total + Number(cnpj[i]) * weight, 0);
    const rest = sum % 11;
    const digit = rest < 2 ? 0 : 11 - rest;
    if (digit !== Number(cnpj[size])) return false;
  }
  return true;
}

export function isValidCpfCnpj(value) {
  const digits = onlyDigits(value);
  return digits.length === 11 ? cpfIsValid(digits) : cnpjIsValid(digits);
}
