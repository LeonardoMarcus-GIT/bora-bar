import {
  ChevronRight,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  Smartphone,
  Store,
  UserRound
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import AddressFields from "../components/AddressFields.jsx";
import InstallGuide from "../components/InstallGuide.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import {
  emptyAddress,
  geocodeAddress,
  normalizeAddress,
  toProfilePayload
} from "../services/addressService.js";
import { signOut, updateUserMetadata } from "../services/authService.js";
import { fetchProfile, saveProfile } from "../services/profilesService.js";
import { checkIsAdmin, fetchPendingCount } from "../services/adminService.js";
import { entry as adminEntry } from "../texts/admin.js";
import { installEntry } from "../texts/install.js";
import { profile as t } from "../texts/account.js";

export default function ProfilePage({
  onLoginRequired,
  onManageBusiness,
  onOpenAdmin,
  onOpenForBusiness,
  onSaved,
  onSignedOut
}) {
  const { isAuthReady, session, user } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [address, setAddress] = useState(emptyAddress);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  // Só o admin do Bora Bar vê o botão do painel admin (null = não é admin).
  const [adminPending, setAdminPending] = useState(null);
  const [isInstallGuideOpen, setIsInstallGuideOpen] = useState(false);

  useEffect(() => {
    if (!user) return undefined;
    let isMounted = true;

    checkIsAdmin()
      .then(async (isAdmin) => {
        if (!isAdmin || !isMounted) return;
        const count = await fetchPendingCount().catch(() => 0);
        if (isMounted) setAdminPending(count);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [user]);

  const initials = useMemo(() => {
    const fallback = user?.email?.slice(0, 2) ?? "BB";
    return (displayName || fallback)
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [displayName, user]);

  useEffect(() => {
    if (!isAuthReady) {
      return;
    }

    if (!user) {
      onLoginRequired();
      return;
    }

    let isMounted = true;
    setIsLoadingProfile(true);
    setFeedback("");
    setDisplayName(user.user_metadata?.display_name ?? "");
    setAddress(
      normalizeAddress({
        city: user.user_metadata?.city,
        cityIbgeCode: user.user_metadata?.city_ibge_code,
        latitude: user.user_metadata?.latitude,
        locationSource: user.user_metadata?.location_source,
        locationUpdatedAt: user.user_metadata?.location_updated_at,
        longitude: user.user_metadata?.longitude,
        neighborhood: user.user_metadata?.neighborhood,
        postalCode: user.user_metadata?.postal_code,
        state: user.user_metadata?.state,
        stateCode: user.user_metadata?.state_code
      })
    );

    fetchProfile(user.id)
      .then((profile) => {
        if (!isMounted) {
          return;
        }

        setDisplayName(profile?.display_name ?? user.user_metadata?.display_name ?? "");
        setAddress(
          normalizeAddress({
            ...profile,
            cityIbgeCode:
              profile?.city_ibge_code ?? user.user_metadata?.city_ibge_code,
            locationSource:
              profile?.location_source ?? user.user_metadata?.location_source,
            locationUpdatedAt:
              profile?.location_updated_at ??
              user.user_metadata?.location_updated_at,
            postalCode: profile?.postal_code ?? user.user_metadata?.postal_code,
            stateCode: profile?.state_code ?? user.user_metadata?.state_code
          })
        );
      })
      .catch(() => {
        console.warn("Perfil em tabela ainda indisponível. Usando metadados do usuário.");
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingProfile(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthReady, onLoginRequired, user]);

  async function handleSave(event) {
    event.preventDefault();
    setIsSaving(true);
    setFeedback("");

    try {
      let profile = {
        displayName: displayName.trim(),
        ...toProfilePayload(address)
      };

      try {
        const { location } = await geocodeAddress(
          profile,
          session?.access_token
        );
        profile = {
          ...profile,
          latitude: location?.latitude ?? profile.latitude,
          locationSource: location?.source ?? profile.locationSource,
          locationUpdatedAt: location?.updatedAt ?? profile.locationUpdatedAt,
          longitude: location?.longitude ?? profile.longitude
        };
        setAddress(normalizeAddress(profile));
      } catch {
        // O perfil ainda pode ser salvo sem coordenada aproximada.
      }

      profile = cleanNullIsland(profile);

      try {
        await saveProfile(user.id, profile);
      } catch {
        await updateUserMetadata({
          display_name: profile.displayName,
          city: profile.city,
          city_ibge_code: profile.cityIbgeCode,
          latitude: profile.latitude,
          location_source: profile.locationSource,
          location_updated_at: profile.locationUpdatedAt,
          longitude: profile.longitude,
          neighborhood: profile.neighborhood,
          postal_code: profile.postalCode,
          state: profile.state,
          state_code: profile.stateCode
        });
      }

      setFeedback(t.saved);
      window.dispatchEvent(
        new CustomEvent("bora-bar-profile-updated", {
          detail: { profile }
        })
      );
      onSaved?.();
    } catch {
      setFeedback(t.saveFailed);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    onSignedOut();
  }

  if (!isAuthReady || isLoadingProfile) {
    return (
      <main className="account-page">
        <section className="empty-state">
          <h2>{t.loadingTitle}</h2>
          <p>{t.loadingCopy}</p>
        </section>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <main className="account-page">
      <section className="profile-panel">
        <div className="profile-summary">
          <div className="profile-avatar" aria-hidden="true">
            {initials}
          </div>
          <div>
            <p className="section-kicker">{t.kicker}</p>
            <h1>{displayName || t.fallbackName}</h1>
            <p>{user.email}</p>
          </div>
        </div>

        <form className="account-form" onSubmit={handleSave}>
          <label>
            <span>{t.nameLabel}</span>
            <div className="field-with-icon">
              <UserRound size={18} aria-hidden="true" />
              <input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder={t.namePlaceholder}
              />
            </div>
          </label>

          <label>
            <span>{t.emailLabel}</span>
            <div className="field-with-icon">
              <Mail size={18} aria-hidden="true" />
              <input value={user.email} disabled />
            </div>
          </label>

          <AddressFields address={address} onChange={setAddress} />

          <button className="primary-action" type="submit" disabled={isSaving}>
            <Save size={18} aria-hidden="true" />
            {isSaving ? t.saving : t.save}
          </button>
          {feedback && <p className="form-feedback">{feedback}</p>}
        </form>

        {adminPending !== null && (
          <button
            className="business-entry-button admin-entry-button"
            type="button"
            onClick={onOpenAdmin}
          >
            <ShieldCheck size={20} aria-hidden="true" />
            <span>
              <strong>{adminEntry.title}</strong>
              <small>{adminEntry.copy}</small>
            </span>
            {adminPending > 0 && <b className="adm-count">{adminEntry.pending(adminPending)}</b>}
          </button>
        )}

        <button
          className="business-entry-button"
          type="button"
          onClick={onManageBusiness}
        >
          <Store size={20} aria-hidden="true" />
          <span>
            <strong>{t.businessAreaTitle}</strong>
            <small>{t.businessAreaCopy}</small>
          </span>
        </button>

        <button
          className="business-learn-button"
          type="button"
          onClick={onOpenForBusiness}
        >
          <span>
            <strong>{t.learnTitle}</strong>
            <small>{t.learnCopy}</small>
          </span>
          <ChevronRight size={19} aria-hidden="true" />
        </button>

        <button
          className="business-learn-button install-entry-button"
          type="button"
          onClick={() => setIsInstallGuideOpen(true)}
        >
          <Smartphone size={20} aria-hidden="true" />
          <span>
            <strong>{installEntry.title}</strong>
            <small>{installEntry.copy}</small>
          </span>
          <ChevronRight size={19} aria-hidden="true" />
        </button>

        <button className="secondary-action" type="button" onClick={handleSignOut}>
          <LogOut size={18} aria-hidden="true" />
          {t.signOut}
        </button>
      </section>
      {isInstallGuideOpen && <InstallGuide onClose={() => setIsInstallGuideOpen(false)} />}
    </main>
  );
}

function cleanNullIsland(profile) {
  if (Number(profile.latitude) !== 0 || Number(profile.longitude) !== 0) {
    return profile;
  }

  return {
    ...profile,
    latitude: null,
    locationSource: "",
    locationUpdatedAt: "",
    longitude: null
  };
}
