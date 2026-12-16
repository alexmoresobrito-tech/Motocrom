import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Download,
  FileText,
  Gauge,
  HelpCircle,
  Info,
  LogIn,
  LogOut,
  Mail,
  MessageSquarePlus,
  Play,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import type { MotoCard, ProgressionState } from '../types/moto';
import type { LevelProgressInfo } from '../utils/progression';
import {
  ACHIEVEMENT_XP_BONUS,
  DUPLICATE_XP_RATIO,
  XP_BY_RARITY,
} from '../utils/progression';
import { RARITY_CONFIG, RARITY_ORDER } from '../utils/rarity';
import {
  BIKER_BADGES,
  sanitizeDisplayName,
  validateAndSanitizeBackup,
  type BikerBadgeId,
  type GarageBackupPayload,
  type RiderProfile,
} from '../utils/preferences';
import { usePreferences } from '../context/PreferencesContext';
import { BikerBadgeIcon, getBadgeMeta } from './BikerBadgeIcon';
import {
  triggerButtonHaptic,
  triggerFlipFeedback,
  triggerTestSoundFeedback,
} from '../utils/feedback';

interface SettingsViewProps {
  user: User | null;
  riderProfile: RiderProfile;
  levelInfo: LevelProgressInfo;
  cards: MotoCard[];
  progression: ProgressionState;
  localCardsCount: number;
  onBack: () => void;
  onOpenAuthModal: () => void;
  onSaveRiderProfile: (displayName: string, badgeId: BikerBadgeId) => Promise<void>;
  onSignOut: () => Promise<void> | void;
  onSyncNow: () => Promise<{ count: number }>;
  onRestoreBackup: (backup: GarageBackupPayload) => Promise<{ importedCount: number }>;
  onClearLocalCache: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

type ActiveModal =
  | null
  | 'confirm-logout'
  | 'confirm-clear-cache'
  | 'confirm-delete-account'
  | 'feedback-form'
  | 'privacy'
  | 'terms';

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  icon,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="py-3.5 flex items-center justify-between gap-4">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-white/80 shrink-0 mt-0.5">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">{label}</p>
          <p className="text-xs text-white/60 mt-0.5 leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => {
          triggerFlipFeedback();
          onChange(!checked);
        }}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1E42] ${
          checked
            ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] border-transparent'
            : 'bg-white/10 border-white/15'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsView({
  user,
  riderProfile,
  levelInfo,
  cards,
  progression,
  localCardsCount,
  onBack,
  onOpenAuthModal,
  onSaveRiderProfile,
  onSignOut,
  onSyncNow,
  onRestoreBackup,
  onClearLocalCache,
  onDeleteAccount,
}: SettingsViewProps) {
  const {
    preferences,
    setUnitSystem,
    setSoundEnabled,
    setSoundVolume,
    setHapticsEnabled,
    setImageQualityMode,
    setSaveOriginalPhotosToGallery,
  } = usePreferences();

  const [soundTestMessage, setSoundTestMessage] = useState<string | null>(null);

  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  // Profile form state
  const [nickname, setNickname] = useState(riderProfile.displayName);
  const [selectedBadge, setSelectedBadge] = useState<BikerBadgeId>(
    riderProfile.badgeId
  );
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setNickname(riderProfile.displayName);
    setSelectedBadge(riderProfile.badgeId);
  }, [riderProfile.displayName, riderProfile.badgeId]);

  // Data management state
  const [isSyncing, setIsSyncing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [dataStatus, setDataStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Collapsible guide & modals
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  // Bug report / suggestion form state
  const [feedbackKind, setFeedbackKind] = useState<'bug' | 'moto'>('moto');
  const [feedbackSubject, setFeedbackSubject] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const activeBadgeMeta = getBadgeMeta(selectedBadge);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileStatus(null);
    const cleaned = sanitizeDisplayName(nickname);
    setIsSavingProfile(true);
    try {
      await onSaveRiderProfile(cleaned, selectedBadge);
      setNickname(cleaned);
      setProfileStatus({
        type: 'success',
        text: user
          ? 'Perfil de piloto actualizado en la nube.'
          : 'Perfil guardado en este dispositivo.',
      });
    } catch (err: unknown) {
      setProfileStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar el perfil.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSyncClick = async () => {
    setDataStatus(null);
    setIsSyncing(true);
    try {
      const { count } = await onSyncNow();
      setDataStatus({
        type: 'success',
        text: `Sincronización completada. ${count} ${
          count === 1 ? 'cromo' : 'cromos'
        } al día con Supabase.`,
      });
    } catch (err: unknown) {
      setDataStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Error al sincronizar con Supabase.',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportJson = () => {
    setDataStatus(null);
    try {
      const payload: GarageBackupPayload = {
        app: 'MotoDex',
        version: 1,
        exportedAt: new Date().toISOString(),
        progression,
        profile: {
          displayName: sanitizeDisplayName(nickname),
          badgeId: selectedBadge,
        },
        cards,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = url;
      link.download = `motodex-backup-${dateStr}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setDataStatus({
        type: 'success',
        text: `Copia de seguridad exportada (${cards.length} ${
          cards.length === 1 ? 'cromo' : 'cromos'
        }).`,
      });
    } catch {
      setDataStatus({
        type: 'error',
        text: 'No se pudo generar el archivo de copia de seguridad.',
      });
    }
  };

  const handleRestoreFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDataStatus(null);
    if (file.size > 25 * 1024 * 1024) {
      setDataStatus({
        type: 'error',
        text: 'El archivo supera el límite máximo permitido (25 MB).',
      });
      return;
    }

    setIsRestoring(true);
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText) as unknown;
      const validated = validateAndSanitizeBackup(parsed);
      const { importedCount } = await onRestoreBackup(validated);
      setDataStatus({
        type: 'success',
        text:
          importedCount > 0
            ? `Copia restaurada: ${importedCount} ${
                importedCount === 1 ? 'cromo nuevo añadido' : 'cromos nuevos añadidos'
              }.`
            : 'Copia verificada: todos esos cromos ya estaban en tu garaje.',
      });
    } catch (err: unknown) {
      setDataStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No se pudo leer el archivo JSON de copia.',
      });
    } finally {
      setIsRestoring(false);
    }
  };

  const handleConfirmClearCache = async () => {
    setIsClearingCache(true);
    setDataStatus(null);
    try {
      await onClearLocalCache();
      setActiveModal(null);
      setDataStatus({
        type: 'success',
        text: user
          ? 'Caché local borrada. Tu garaje en la nube sigue intacto.'
          : 'Caché local y cromos del dispositivo eliminados.',
      });
    } catch {
      setDataStatus({
        type: 'error',
        text: 'No se pudo limpiar por completo la caché local.',
      });
    } finally {
      setIsClearingCache(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (user && deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR') {
      return;
    }
    setIsDeletingAccount(true);
    try {
      await onDeleteAccount();
      setActiveModal(null);
    } catch (err: unknown) {
      setDataStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No se pudo eliminar la cuenta en este momento.',
      });
      setActiveModal(null);
    } finally {
      setIsDeletingAccount(false);
      setDeleteConfirmText('');
    }
  };

  const mailtoHref = (() => {
    const typeLabel =
      feedbackKind === 'bug' ? 'Reporte de fallo' : 'Sugerencia de moto';
    const subject = encodeURIComponent(
      `[MotoDex v1.0] ${typeLabel}: ${feedbackSubject.trim() || 'Sin asunto'}`
    );
    const body = encodeURIComponent(
      `Tipo: ${typeLabel}\nCuenta: ${
        user?.email || 'Modo Invitado'
      }\n\nDetalles:\n${feedbackMessage.trim()}`
    );
    return `mailto:soporte@motodex.app?subject=${subject}&body=${body}`;
  })();

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pt-5 pb-28 lg:py-8">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-white transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight truncate">
              Ajustes y Perfil
            </h1>
            <p className="text-xs sm:text-sm text-white/60 truncate">
              Cuenta de piloto, unidades del escáner, copias y privacidad
            </p>
          </div>
        </div>
      </header>

      <div className="mt-6 flex flex-col gap-6">
        {/* 1. CUENTA Y PERFIL DE USUARIO */}
        <section className="rounded-3xl bg-[#111119]/90 border border-white/[0.08] p-5 sm:p-6 shadow-xl">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <UserRound className="w-5 h-5 text-[#FF4D6A]" />
              <h2 className="font-display font-bold text-lg text-white">
                Cuenta y Perfil de Piloto
              </h2>
            </div>
            <span className="font-mono text-xs text-purple-300 font-semibold">
              Nivel {levelInfo.level} · {levelInfo.rank}
            </span>
          </div>

          {/* Account Status Card */}
          <div className="rounded-2xl bg-[#0B0B11] border border-white/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${activeBadgeMeta.bgClass} border flex items-center justify-center shrink-0`}
              >
                <BikerBadgeIcon
                  badgeId={selectedBadge}
                  className={`w-6 h-6 ${activeBadgeMeta.accentClass}`}
                />
              </div>
              <div className="min-w-0">
                {user ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1">
                        <Cloud className="w-3.5 h-3.5" />
                        <span>Conectado a Supabase</span>
                      </span>
                    </div>
                    <p className="font-display font-bold text-sm sm:text-base text-white truncate mt-0.5">
                      {nickname.trim() || user.email?.split('@')[0] || 'Piloto'}
                    </p>
                    <p className="text-xs text-white/55 truncate">{user.email}</p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-semibold text-amber-300">
                      Modo Invitado (solo en este dispositivo)
                    </p>
                    <p className="font-display font-bold text-sm sm:text-base text-white mt-0.5">
                      {nickname.trim() || 'Piloto Invitado'}
                    </p>
                    <p className="text-xs text-white/55">
                      {localCardsCount > 0
                        ? `Tienes ${localCardsCount} ${
                            localCardsCount === 1 ? 'cromo' : 'cromos'
                          } listos para subir a la nube.`
                        : 'Crea una cuenta gratis para sincronizar tus cromos.'}
                    </p>
                  </>
                )}
              </div>
            </div>

            {!user ? (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-lg shadow-[#FF1E42]/20 hover:brightness-110 transition-all shrink-0 whitespace-nowrap"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Iniciar sesión y sincronizar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveModal('confirm-logout')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FF1E42]/12 hover:bg-[#FF1E42]/22 border border-[#FF1E42]/30 text-[#FF4D6A] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shrink-0 whitespace-nowrap"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Cerrar sesión</span>
              </button>
            )}
          </div>

          {/* Edit Nickname & Biker Badge Form */}
          <form onSubmit={(e) => void handleProfileSubmit(e)} className="mt-5 flex flex-col gap-4">
            <div>
              <label
                htmlFor="rider-nickname-input"
                className="block text-xs font-semibold text-white/75 mb-1.5"
              >
                Nombre de piloto / Apodo
              </label>
              <input
                id="rider-nickname-input"
                type="text"
                maxLength={32}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Ej. Valentino46, GhostRider..."
                className="min-h-[46px] w-full rounded-xl bg-[#0B0B11] border border-white/12 px-3.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#FF1E42]"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-white/75 mb-2">
                Insignia / Avatar motero
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {BIKER_BADGES.map((badge) => {
                  const isSelected = selectedBadge === badge.id;
                  return (
                    <button
                      key={badge.id}
                      type="button"
                      onClick={() => {
                        triggerFlipFeedback();
                        setSelectedBadge(badge.id);
                      }}
                      aria-label={badge.label}
                      aria-pressed={isSelected}
                      title={badge.label}
                      className={`min-h-[52px] rounded-2xl border flex flex-col items-center justify-center gap-1 p-2 transition-all ${
                        isSelected
                          ? `bg-gradient-to-br ${badge.bgClass} ring-2 ring-[#FF1E42] scale-[1.02]`
                          : 'bg-[#0B0B11] border-white/[0.08] hover:border-white/25'
                      }`}
                    >
                      <BikerBadgeIcon
                        badgeId={badge.id}
                        className={`w-5 h-5 ${
                          isSelected ? badge.accentClass : 'text-white/55'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-white/50 mt-1.5">
                Seleccionada:{' '}
                <span className="text-white/80 font-medium">
                  {activeBadgeMeta.label}
                </span>
              </p>
            </div>

            {profileStatus && (
              <div
                role={profileStatus.type === 'error' ? 'alert' : 'status'}
                className={`rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border ${
                  profileStatus.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
                    : 'bg-[#FF1E42]/10 border-[#FF1E42]/35 text-red-200'
                }`}
              >
                {profileStatus.type === 'success' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#FF4D6A] shrink-0" />
                )}
                <span>{profileStatus.text}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {isSavingProfile ? 'Guardando...' : 'Guardar perfil'}
              </button>
            </div>
          </form>
        </section>

        {/* 2. SONIDO, VOLUMEN Y VIBRACIÓN */}
        <section className="rounded-3xl bg-[#111119]/90 border border-white/[0.08] p-5 sm:p-6 shadow-xl">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              {preferences.soundEnabled && preferences.soundVolume > 0 ? (
                <Volume2 className="w-5 h-5 text-[#FF4D6A]" />
              ) : (
                <VolumeX className="w-5 h-5 text-white/50" />
              )}
              <h2 className="font-display font-bold text-lg text-white">
                Sonido, Volumen y Vibración
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold text-white/65">
              {!preferences.soundEnabled
                ? 'Silenciado'
                : `${preferences.soundVolume}%`}
            </span>
          </div>

          {/* Volume Slider + Test Button */}
          <div className="pb-4 border-b border-white/[0.07]">
            <div className="flex items-center justify-between gap-3 mb-2">
              <label
                htmlFor="effects-volume-slider"
                className="text-sm font-semibold text-white"
              >
                Volumen general de efectos
              </label>
              <span className="font-mono text-xs font-bold text-[#FF4D6A]">
                {preferences.soundVolume} %
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1 flex items-center gap-3">
                <span className="font-mono text-[11px] text-white/45 w-6">
                  0%
                </span>
                <input
                  id="effects-volume-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={preferences.soundVolume}
                  onChange={(e) => {
                    setSoundTestMessage(null);
                    setSoundVolume(Number(e.target.value));
                  }}
                  aria-label="Volumen general de efectos"
                  className={`w-full h-2 rounded-full appearance-none cursor-pointer bg-white/15 accent-[#FF1E42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1E42] ${
                    !preferences.soundEnabled ? 'opacity-50' : ''
                  }`}
                />
                <span className="font-mono text-[11px] text-white/45 w-9 text-right">
                  100%
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  const played = triggerTestSoundFeedback();
                  setSoundTestMessage(
                    played
                      ? `Sonido reproducido al ${preferences.soundVolume}%.`
                      : 'Activa los efectos y sube el volumen por encima del 0% para escucharlo.'
                  );
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-[#FF1E42]/20 hover:brightness-110 active:scale-[0.98] transition-all shrink-0 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>Probar sonido</span>
              </button>
            </div>

            {soundTestMessage && (
              <p role="status" className="mt-2 text-xs text-white/65">
                {soundTestMessage}
              </p>
            )}
          </div>

          {/* Independent Mute Sound & Haptics Switches */}
          <div className="divide-y divide-white/[0.07]">
            <ToggleSwitch
              checked={!preferences.soundEnabled}
              onChange={(muted) => {
                setSoundTestMessage(null);
                setSoundEnabled(!muted);
              }}
              label="Silenciar efectos de sonido"
              description="Desactiva por completo los tonos de escáner, desbloqueo de cromo y subida de nivel."
              icon={<VolumeX className="w-4 h-4 text-[#FF4D6A]" />}
            />

            <ToggleSwitch
              checked={preferences.hapticsEnabled}
              onChange={(enabled) => {
                setHapticsEnabled(enabled);
                if (enabled) {
                  triggerButtonHaptic();
                }
              }}
              label="Vibración háptica"
              description="Activa la respuesta táctil del móvil al pulsar botones o completar un escaneo."
              icon={<Smartphone className="w-4 h-4 text-purple-300" />}
            />
          </div>
        </section>

        {/* 3. PREFERENCIAS DE PANTALLA Y ESCÁNER */}
        <section className="rounded-3xl bg-[#111119]/90 border border-white/[0.08] p-5 sm:p-6 shadow-xl">
          <div className="flex items-center gap-2.5 mb-4">
            <Gauge className="w-5 h-5 text-purple-400" />
            <h2 className="font-display font-bold text-lg text-white">
              Preferencias de Pantalla y Escáner
            </h2>
          </div>

          {/* Unit Selector */}
          <div className="pb-4 border-b border-white/[0.07]">
            <p className="text-sm font-semibold text-white">
              Unidades de potencia y velocidad
            </p>
            <p className="text-xs text-white/60 mt-0.5">
              Adapta automáticamente los datos técnicos en todos tus cromos y capturas.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#0B0B11] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  triggerFlipFeedback();
                  setUnitSystem('metric');
                }}
                aria-pressed={preferences.unitSystem === 'metric'}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  preferences.unitSystem === 'metric'
                    ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white shadow-md shadow-[#FF1E42]/20'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                CV / km/h (Europa)
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerFlipFeedback();
                  setUnitSystem('imperial');
                }}
                aria-pressed={preferences.unitSystem === 'imperial'}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  preferences.unitSystem === 'imperial'
                    ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white shadow-md shadow-[#FF1E42]/20'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                HP / mph (EE. UU. / UK)
              </button>
            </div>
          </div>

          {/* Image Quality / Data Saver Selector */}
          <div className="py-4 border-b border-white/[0.07]">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-sky-400 shrink-0" />
              <p className="text-sm font-semibold text-white">
                Calidad de imagen y ahorro de datos
              </p>
            </div>
            <p className="text-xs text-white/60 mt-0.5">
              El modo Ahorro de datos reduce el peso de la foto enviada al escáner para conexiones lentas en carretera.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#0B0B11] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  triggerFlipFeedback();
                  setImageQualityMode('normal');
                }}
                aria-pressed={preferences.imageQualityMode === 'normal'}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  preferences.imageQualityMode === 'normal'
                    ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white shadow-md shadow-[#FF1E42]/20'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                Normal (Alta nitidez)
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerFlipFeedback();
                  setImageQualityMode('data-saver');
                }}
                aria-pressed={preferences.imageQualityMode === 'data-saver'}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  preferences.imageQualityMode === 'data-saver'
                    ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white shadow-md shadow-[#FF1E42]/20'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                Ahorro de datos
              </button>
            </div>
          </div>

          <div className="divide-y divide-white/[0.07]">
            <ToggleSwitch
              checked={preferences.saveOriginalPhotosToGallery}
              onChange={setSaveOriginalPhotosToGallery}
              label="Guardar fotos originales en la galería"
              description="Al cazar una moto válida, descarga una copia de la foto original en tu dispositivo además de guardarla en la app."
              icon={<Camera className="w-4 h-4 text-purple-300" />}
            />
          </div>
        </section>

        {/* 4. GESTIÓN DE DATOS Y GARAJE */}
        <section className="rounded-3xl bg-[#111119]/90 border border-white/[0.08] p-5 sm:p-6 shadow-xl">
          <div className="flex items-center gap-2.5 mb-4">
            <Cloud className="w-5 h-5 text-sky-400" />
            <h2 className="font-display font-bold text-lg text-white">
              Gestión de Datos y Garaje
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void handleSyncClick()}
              disabled={!user || isSyncing}
              className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#0B0B11] hover:bg-white/[0.06] border border-white/10 text-left flex items-center justify-between gap-3 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <RefreshCw
                  className={`w-5 h-5 text-emerald-400 shrink-0 ${
                    isSyncing ? 'animate-spin' : ''
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    {isSyncing ? 'Sincronizando...' : 'Sincronizar ahora'}
                  </p>
                  <p className="text-[11px] text-white/55 truncate">
                    {user
                      ? 'Descarga y sube cromos con Supabase'
                      : 'Inicia sesión para activar la nube'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white/35 shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#0B0B11] hover:bg-white/[0.06] border border-white/10 text-left flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Download className="w-5 h-5 text-purple-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    Exportar copia de seguridad (.json)
                  </p>
                  <p className="text-[11px] text-white/55 truncate">
                    Descarga tus {cards.length} cromos y progreso XP
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white/35 shrink-0" />
            </button>

            <button
              type="button"
              disabled={isRestoring}
              onClick={() => restoreInputRef.current?.click()}
              className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#0B0B11] hover:bg-white/[0.06] border border-white/10 text-left flex items-center justify-between gap-3 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Upload className="w-5 h-5 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    {isRestoring ? 'Restaurando...' : 'Restaurar copia (.json)'}
                  </p>
                  <p className="text-[11px] text-white/55 truncate">
                    Importa un archivo de respaldo guardado
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white/35 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('confirm-clear-cache')}
              className="min-h-[52px] px-4 py-3 rounded-2xl bg-[#0B0B11] hover:bg-white/[0.06] border border-white/10 text-left flex items-center justify-between gap-3 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Trash2 className="w-5 h-5 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    Borrar caché local
                  </p>
                  <p className="text-[11px] text-white/55 truncate">
                    Libera este dispositivo sin borrar la nube
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white/35 shrink-0" />
            </button>
          </div>

          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleRestoreFileChange(e)}
            className="hidden"
          />

          {dataStatus && (
            <div
              role={dataStatus.type === 'error' ? 'alert' : 'status'}
              className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border ${
                dataStatus.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
                  : 'bg-[#FF1E42]/10 border-[#FF1E42]/35 text-red-200'
              }`}
            >
              {dataStatus.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[#FF4D6A] shrink-0" />
              )}
              <span>{dataStatus.text}</span>
            </div>
          )}

          {/* Danger Zone */}
          <div className="mt-5 pt-5 border-t border-white/[0.08]">
            <div className="rounded-2xl bg-[#FF1E42]/[0.06] border border-[#FF1E42]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#FF4D6A]">
                  Zona de peligro
                </p>
                <p className="text-sm font-semibold text-white mt-0.5">
                  Eliminar mi cuenta y todos mis datos
                </p>
                <p className="text-xs text-white/60 mt-0.5 leading-relaxed">
                  Derecho de supresión (RGPD): borra permanentemente tu perfil, cromos y progreso en la nube y en este dispositivo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText('');
                  setActiveModal('confirm-delete-account');
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FF1E42] hover:brightness-110 text-white text-xs font-bold shrink-0 whitespace-nowrap transition-all"
              >
                Eliminar cuenta y datos
              </button>
            </div>
          </div>
        </section>

        {/* 4. INFORMACIÓN, AYUDA Y LEGALIDAD */}
        <section className="rounded-3xl bg-[#111119]/90 border border-white/[0.08] p-5 sm:p-6 shadow-xl">
          <div className="flex items-center gap-2.5 mb-4">
            <HelpCircle className="w-5 h-5 text-[#FF4D6A]" />
            <h2 className="font-display font-bold text-lg text-white">
              Información, Ayuda y Legalidad
            </h2>
          </div>

          {/* Collapsible Guide: Cómo funciona y Rarezas */}
          <div className="rounded-2xl bg-[#0B0B11] border border-white/[0.08] overflow-hidden">
            <button
              type="button"
              onClick={() => setGuideOpen((prev) => !prev)}
              aria-expanded={guideOpen}
              className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                <span className="text-sm font-semibold text-white">
                  Cómo funciona y Rarezas
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-white/55 transition-transform shrink-0 ${
                  guideOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {guideOpen && (
              <div className="px-4 pb-4 pt-2 border-t border-white/[0.07] flex flex-col gap-4 text-xs text-white/75 leading-relaxed">
                <div>
                  <h3 className="font-display font-bold text-sm text-white mb-1">
                    Cálculo de puntos XP y niveles
                  </h3>
                  <p>
                    Cada moto nueva que cazas otorga experiencia según su rareza. Si ya tienes ese modelo en tu garaje, recibes un{' '}
                    <strong className="text-white">
                      {Math.round(DUPLICATE_XP_RATIO * 100)}% de XP
                    </strong>{' '}
                    como captura repetida. Cada logro desbloqueado añade{' '}
                    <strong className="text-amber-300">
                      +{ACHIEVEMENT_XP_BONUS} XP
                    </strong>{' '}
                    extra, y cada nivel requiere{' '}
                    <strong className="text-white">Nivel × 500 XP</strong> para subir al siguiente rango.
                  </p>
                </div>

                <div>
                  <h3 className="font-display font-bold text-sm text-white mb-2">
                    Niveles de rareza
                  </h3>
                  <div className="divide-y divide-white/[0.07] rounded-xl bg-white/[0.02] border border-white/[0.06] px-3">
                    {RARITY_ORDER.map((key) => {
                      const tier = RARITY_CONFIG[key];
                      const xp = XP_BY_RARITY[key];
                      return (
                        <div
                          key={key}
                          className="py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-3.5 h-3.5 rounded-sm shrink-0 ${tier.frameClass}`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <span
                                className={`font-bold text-xs ${tier.accentTextClass}`}
                              >
                                {tier.label}
                              </span>
                              <p className="text-[11px] text-white/55 truncate">
                                {tier.description}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-bold text-amber-300 shrink-0">
                            +{xp} XP
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Rows */}
          <div className="mt-3 divide-y divide-white/[0.07] rounded-2xl bg-[#0B0B11] border border-white/[0.08] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                setFeedbackSubmitted(false);
                setActiveModal('feedback-form');
              }}
              className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <MessageSquarePlus className="w-4 h-4 text-[#FF4D6A] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Reportar un fallo o sugerir moto
                  </p>
                  <p className="text-[11px] text-white/55">
                    Envíanos modelos que falten en el catálogo o incidencias
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white/35 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('privacy')}
              className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-sm font-semibold text-white">
                  Política de Privacidad
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-white/35 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('terms')}
              className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-purple-300 shrink-0" />
                <span className="text-sm font-semibold text-white">
                  Términos de Uso
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-white/35 shrink-0" />
            </button>
          </div>

          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-white/45 px-1">
            <span className="inline-flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              <span>
                Las fotos capturadas son solo para uso personal de colección y no deben mostrar matrículas ni caras identificables.
              </span>
            </span>
            <span className="font-mono font-semibold text-white/65 shrink-0">
              MotoDex v1.0
            </span>
          </div>
        </section>
      </div>

      {/* MODALS */}
      {activeModal === 'confirm-logout' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar cierre de sesión"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#111119] border border-white/15 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-bold text-lg text-white">
              ¿Cerrar sesión?
            </h3>
            <p className="text-xs sm:text-sm text-white/70 mt-2 leading-relaxed">
              Tus cromos, nivel XP y logros seguirán guardados de forma segura en tu cuenta de Supabase para cuando vuelvas a entrar.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null);
                  void onSignOut();
                }}
                className="min-h-[44px] rounded-xl bg-[#FF1E42] hover:brightness-110 text-sm font-semibold text-white"
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'confirm-clear-cache' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar borrado de caché local"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#111119] border border-white/15 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-bold text-lg text-white">
              ¿Borrar caché local?
            </h3>
            <p className="text-xs sm:text-sm text-white/70 mt-2 leading-relaxed">
              {user
                ? 'Se eliminarán los datos temporales almacenados en este navegador, pero tu colección y progreso en Supabase no se verán afectados.'
                : 'Al estar en Modo Invitado, esto eliminará permanentemente los cromos guardados en este dispositivo.'}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isClearingCache}
                onClick={() => void handleConfirmClearCache()}
                className="min-h-[44px] rounded-xl bg-amber-500 hover:brightness-110 text-sm font-bold text-black disabled:opacity-60"
              >
                {isClearingCache ? 'Borrando...' : 'Borrar caché'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'confirm-delete-account' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar eliminación de cuenta y datos"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#111119] border border-[#FF1E42]/40 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-[#FF4D6A]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-display font-bold text-lg text-white">
                Eliminar cuenta y todos mis datos
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-white/75 mt-2.5 leading-relaxed">
              Esta acción es irreversible. Se borrarán de forma permanente todos tus cromos, nivel XP, logros, perfil de piloto y datos almacenados en el dispositivo y en Supabase.
            </p>

            {user && (
              <div className="mt-4">
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Escribe <strong className="text-white font-mono">ELIMINAR</strong> para confirmar:
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="ELIMINAR"
                  className="min-h-[44px] w-full rounded-xl bg-[#0B0B11] border border-white/15 px-3.5 text-sm font-mono text-white focus:outline-none focus:ring-2 focus:ring-[#FF1E42]"
                />
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={
                  isDeletingAccount ||
                  (Boolean(user) &&
                    deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR')
                }
                onClick={() => void handleConfirmDeleteAccount()}
                className="min-h-[44px] rounded-xl bg-[#FF1E42] hover:brightness-110 text-sm font-bold text-white disabled:opacity-45"
              >
                {isDeletingAccount ? 'Eliminando...' : 'Eliminar todo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'feedback-form' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reportar fallo o sugerir moto"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#111119] border border-white/15 p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Cerrar"
              className="absolute top-4 right-4 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/[0.07] hover:bg-white/15 text-white/75"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-display font-bold text-lg text-white pr-8">
              Reportar un fallo o sugerir moto
            </h3>
            <p className="text-xs text-white/60 mt-1">
              ¿Falta algún modelo clásico o has detectado algún error en el escáner?
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0B0B11] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setFeedbackKind('moto')}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  feedbackKind === 'moto'
                    ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Sugerir moto
              </button>
              <button
                type="button"
                onClick={() => setFeedbackKind('bug')}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  feedbackKind === 'bug'
                    ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Reportar fallo
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-3">
              <input
                type="text"
                maxLength={80}
                value={feedbackSubject}
                onChange={(e) => setFeedbackSubject(e.target.value)}
                placeholder={
                  feedbackKind === 'moto'
                    ? 'Ej. Aprilia RSV4 Factory 2024'
                    : 'Ej. Error al girar cromo en Safari'
                }
                className="min-h-[44px] w-full rounded-xl bg-[#0B0B11] border border-white/12 px-3.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#FF1E42]"
              />
              <textarea
                rows={4}
                maxLength={600}
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                placeholder="Describe brevemente los detalles..."
                className="w-full rounded-xl bg-[#0B0B11] border border-white/12 p-3.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#FF1E42] resize-none"
              />
            </div>

            {feedbackSubmitted && (
              <p
                role="status"
                className="mt-3 text-xs text-emerald-300 flex items-center gap-1.5"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>¡Mensaje preparado! Puedes enviarlo desde tu gestor de correo.</span>
              </p>
            )}

            <div className="mt-4 flex items-center gap-2.5">
              <a
                href={mailtoHref}
                onClick={() => setFeedbackSubmitted(true)}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:brightness-110 transition-all"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Enviar por correo</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {(activeModal === 'privacy' || activeModal === 'terms') && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md px-4 py-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={
            activeModal === 'privacy' ? 'Política de Privacidad' : 'Términos de Uso'
          }
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-[#111119] border border-white/15 p-6 shadow-2xl relative my-auto max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Cerrar documento"
              className="absolute top-4 right-4 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/[0.07] hover:bg-white/15 text-white/75"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-display font-bold text-xl text-white pr-8 flex items-center gap-2">
              {activeModal === 'privacy' ? (
                <>
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>Política de Privacidad</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-5 h-5 text-purple-300 shrink-0" />
                  <span>Términos de Uso</span>
                </>
              )}
            </h3>

            <div className="mt-4 overflow-y-auto pr-1 flex flex-col gap-3 text-xs sm:text-sm text-white/75 leading-relaxed">
              {activeModal === 'privacy' ? (
                <>
                  <p>
                    <strong className="text-white">1. Responsable y Finalidad:</strong>{' '}
                    MotoDex (MotoCromo) trata tu correo electrónico, apodo de piloto y colección de cromos exclusivamente para ofrecerte la funcionalidad de garaje personal y sincronización entre dispositivos mediante Supabase.
                  </p>
                  <p>
                    <strong className="text-white">2. Fotografías y Privacidad en vía pública:</strong>{' '}
                    Las fotos de motos capturadas son únicamente para uso personal de colección dentro de tu garaje privado.{' '}
                    <strong className="text-white">
                      No debes fotografiar ni almacenar matrículas legibles ni caras de personas de forma identificable.
                    </strong>{' '}
                    Las imágenes enviadas al escáner de IA se procesan en el momento para identificar el modelo y no se utilizan para entrenar modelos públicos.
                  </p>
                  <p>
                    <strong className="text-white">3. Derechos RGPD (Europa):</strong>{' '}
                    Puedes exportar todos tus datos en formato JSON en cualquier momento o ejercer tu derecho de supresión inmediata desde el botón{' '}
                    <em>«Eliminar mi cuenta y todos mis datos»</em> en Ajustes.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong className="text-white">1. Uso personal y responsable:</strong>{' '}
                    MotoDex v1.0 es una aplicación de entretenimiento y coleccionismo digital. Las capturas realizadas en la calle son exclusivamente para tu colección personal y está prohibido utilizarlas con fines comerciales o de suplantación.
                  </p>
                  <p>
                    <strong className="text-white">2. Matrículas y terceros:</strong>{' '}
                    Al utilizar el escáner te comprometes a respetar la privacidad ajena y evitar que aparezcan matrículas identificables o rostros de personas en tus cromos y capturas compartidas.
                  </p>
                  <p>
                    <strong className="text-white">3. Datos técnicos orientativos:</strong>{' '}
                    La potencia, cilindrada, velocidad máxima, valoración y rareza generadas por el escáner son estimaciones orientativas basadas en especificaciones de serie y pueden variar respecto a unidades modificadas.
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white shrink-0"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
