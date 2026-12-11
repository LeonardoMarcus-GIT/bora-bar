// Painel admin do Bora Bar (pages/AdminPage.jsx): só a conta que está em
// public.app_admins consegue ler os pedidos de todos e chamar as funções abaixo.
import { isSupabaseConfigured, supabase } from "./supabaseClient.js";
import { SIGNUP_COLUMNS, isMissingTableError, mapSignup } from "./signupService.js";

export async function checkIsAdmin() {
  if (!isSupabaseConfigured) {
    return false;
  }

  const { data, error } = await supabase.rpc("is_app_admin");
  return !error && data === true;
}

// Quantos pedidos esperam resposta (cadastros novos + pedidos de acesso).
export async function fetchPendingCount() {
  const [signups, claims] = await Promise.all([
    supabase.from("bar_signups").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("bar_claims").select("id", { count: "exact", head: true }).eq("status", "pending")
  ]);

  return (signups.count ?? 0) + (claims.count ?? 0);
}

export async function fetchAdminOverview() {
  const [signupsResult, claimsResult, barsResult, membersResult] = await Promise.all([
    supabase
      .from("bar_signups")
      .select(SIGNUP_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("bar_claims")
      .select("id, bar_id, status, contact_name, contact_phone, business_document, message, review_notes, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: true }),
    supabase
      .from("bars")
      .select("id, name, neighborhood, city, image_url, is_listed, is_active, created_at")
      .order("created_at", { ascending: false }),
    supabase.from("bar_members").select("bar_id, role")
  ]);

  for (const result of [signupsResult, claimsResult, barsResult, membersResult]) {
    if (result.error && !isMissingTableError(result.error)) {
      throw result.error;
    }
  }

  const ownerCount = new Map();
  for (const member of membersResult.data ?? []) {
    ownerCount.set(member.bar_id, (ownerCount.get(member.bar_id) ?? 0) + 1);
  }

  const bars = (barsResult.data ?? []).map((bar) => ({
    id: bar.id,
    name: bar.name,
    neighborhood: bar.neighborhood,
    city: bar.city,
    image: bar.image_url,
    isListed: bar.is_listed ?? true,
    isActive: bar.is_active ?? true,
    hasOwner: ownerCount.has(bar.id),
    createdAt: bar.created_at
  }));
  const barsById = new Map(bars.map((bar) => [bar.id, bar]));
  const signups = (signupsResult.data ?? []).map(mapSignup);

  return {
    pendingSignups: signups
      .filter((signup) => signup.status === "pending")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    reviewedSignups: signups.filter((signup) => signup.status !== "pending").slice(0, 10),
    pendingClaims: (claimsResult.data ?? []).map((claim) => ({
      id: claim.id,
      barId: claim.bar_id,
      barName: barsById.get(claim.bar_id)?.name ?? claim.bar_id,
      contactName: claim.contact_name,
      contactPhone: claim.contact_phone,
      businessDocument: claim.business_document ?? "",
      message: claim.message ?? "",
      createdAt: claim.created_at
    })),
    bars
  };
}

async function callRpc(name, params) {
  const { data, error } = await supabase.rpc(name, params);

  if (error) {
    throw error;
  }

  return data;
}

// Devolve o id final do bar criado (pode ganhar -2 se o id já existir).
export function approveSignup(signupId, barId) {
  return callRpc("approve_bar_signup", { target_signup_id: signupId, new_bar_id: barId });
}

export function rejectSignup(signupId, notes) {
  return callRpc("reject_bar_signup", { target_signup_id: signupId, notes });
}

export function reviewClaim(claimId, approve, notes = "") {
  return callRpc("review_bar_claim", { target_claim_id: claimId, approve, notes });
}

export function setBarListed(barId, listed) {
  return callRpc("set_bar_listed", { target_bar_id: barId, listed });
}

// "Bar do Zé & Cia" -> "bar-do-ze-cia" (id do bar e endereço /r/<id>).
export function slugify(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}
