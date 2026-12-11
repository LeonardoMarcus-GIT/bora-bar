// Cadastro "Tenho um bar": o dono envia os dados do estabelecimento e o pedido
// fica em análise até o admin aprovar (tabela bar_signups).
import { isSupabaseConfigured, supabase } from "./supabaseClient.js";
import { formatFullAddress, normalizeAddress } from "./addressService.js";
import { shrinkImage } from "./businessImageService.js";

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const SIGNUP_COLUMNS =
  "id, user_id, bar_name, contact_name, phone, address, postal_code, street, address_number, address_complement, neighborhood, city, state, state_code, hours, image_url, status, review_notes, bar_id, reviewed_at, created_at";

function ensureSupabase() {
  if (!isSupabaseConfigured) {
    throw new Error("SIGNUP_UNAVAILABLE");
  }
}

// A tabela ainda não existe (migração não aplicada): o app segue sem o cadastro.
export function isMissingTableError(error) {
  return ["42P01", "PGRST205", "PGRST202"].includes(error?.code);
}

export function mapSignup(row) {
  return {
    id: row.id,
    userId: row.user_id,
    barName: row.bar_name,
    contactName: row.contact_name,
    phone: row.phone,
    address: row.address,
    postalCode: row.postal_code ?? "",
    street: row.street ?? "",
    addressNumber: row.address_number ?? "",
    addressComplement: row.address_complement ?? "",
    neighborhood: row.neighborhood,
    city: row.city,
    state: row.state ?? "",
    stateCode: row.state_code ?? "",
    hours: row.hours,
    image: row.image_url,
    status: row.status,
    reviewNotes: row.review_notes ?? "",
    barId: row.bar_id ?? "",
    reviewedAt: row.reviewed_at ?? "",
    createdAt: row.created_at
  };
}

export { SIGNUP_COLUMNS };

export async function fetchMySignups(userId) {
  if (!isSupabaseConfigured) {
    return [];
  }

  const { data, error } = await supabase
    .from("bar_signups")
    .select(SIGNUP_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingTableError(error)) {
      return [];
    }
    throw error;
  }

  return data.map(mapSignup);
}

// Foto da fachada ou do salão. Vai para bar-images/cadastros/<usuário>/ e vira
// a capa do bar quando o cadastro é aprovado.
export async function uploadSignupImage(userId, file) {
  ensureSupabase();

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("INVALID_IMAGE_TYPE");
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("IMAGE_TOO_LARGE");
  }

  const image = await shrinkImage(file, 1600, 1600);
  const extension = image.type === "image/webp" ? "webp" : image.type.split("/")[1] || "jpg";
  const filePath = `cadastros/${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from("bar-images")
    .upload(filePath, image, { contentType: image.type, upsert: false });

  if (error) {
    throw error;
  }

  return supabase.storage.from("bar-images").getPublicUrl(filePath).data.publicUrl;
}

export async function createBarSignup(userId, form) {
  ensureSupabase();

  const address = normalizeAddress(form.address);
  const { data, error } = await supabase
    .from("bar_signups")
    .insert({
      user_id: userId,
      bar_name: form.barName.trim(),
      contact_name: form.contactName.trim(),
      phone: form.phone.trim(),
      address: formatFullAddress(address),
      postal_code: address.postalCode || null,
      street: address.street || null,
      address_number: address.addressNumber || null,
      address_complement: address.addressComplement || null,
      neighborhood: address.neighborhood.trim(),
      city: address.city.trim(),
      state: address.state || null,
      state_code: address.stateCode || null,
      latitude: address.latitude ?? null,
      longitude: address.longitude ?? null,
      hours: form.hours,
      image_url: form.image
    })
    .select(SIGNUP_COLUMNS)
    .single();

  if (error) {
    throw error;
  }

  return mapSignup(data);
}
