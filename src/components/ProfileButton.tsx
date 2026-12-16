import { useState } from 'react';
import { Cloud, LogIn, LogOut, Settings, X } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import type { RiderProfile } from '../utils/preferences';
import { BikerBadgeIcon, getBadgeMeta } from './BikerBadgeIcon';

interface ProfileButtonProps {
  user: User | null;
  riderProfile: RiderProfile;
  level: number;
  rank: string;
  isSettingsActive: boolean;
  onOpenSettings: () => void;
  onOpenAuthModal: () => void;
  onSignOut: () => void;
}

export function ProfileButton({
  user,
  riderProfile,
  level,
  rank,
  isSettingsActive,
  onOpenSettings,
  onOpenAuthModal,
  onSignOut,
}: ProfileButtonProps) {
  const [openMenu, setOpenMenu] = useState(false);
  const badgeMeta = getBadgeMeta(riderProfile.badgeId);

  const displayName =
    riderProfile.displayName.trim() ||
    (user
      ? (user.user_metadata?.full_name as string | undefined)?.split(' ')[0] ||
        user.email?.split('@')[0] ||
        'Piloto'
      : 'Invitado');

  return (
    <div className="flex items-center gap-1.5">
      {!user ? (
        <button
          type="button"
          onClick={onOpenAuthModal}
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <LogIn className="w-3.5 h-3.5 text-[#FF4D6A] shrink-0" />
          <span>Entrar</span>
        </button>
      ) : (
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => !prev)}
            aria-expanded={openMenu}
            className="min-h-[40px] pl-2 pr-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <span
              className={`w-6 h-6 rounded-lg bg-gradient-to-br ${badgeMeta.bgClass} border flex items-center justify-center shrink-0`}
            >
              <BikerBadgeIcon
                badgeId={riderProfile.badgeId}
                className={`w-3.5 h-3.5 ${badgeMeta.accentClass}`}
              />
            </span>
            <span className="max-w-[90px] truncate">{displayName}</span>
          </button>

          {openMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setOpenMenu(false)}
                aria-hidden="true"
              />
              <div
                role="dialog"
                aria-label="Menú de cuenta"
                className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#13131D] border border-white/15 p-4 shadow-2xl z-50"
              >
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-white truncate">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-white/55 truncate">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenMenu(false)}
                    aria-label="Cerrar menú"
                    className="p-1 text-white/45 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="py-3 border-b border-white/10 flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center gap-2 text-emerald-300 font-medium">
                    <Cloud className="w-3.5 h-3.5 shrink-0" />
                    <span>Guardado en la nube activo</span>
                  </div>
                  <p className="text-white/60">
                    Nivel {level} · {rank}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(false);
                    onOpenSettings();
                  }}
                  className="mt-3 w-full min-h-[40px] px-3 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                  <span>Ajustes y Perfil</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(false);
                    onSignOut();
                  }}
                  className="mt-2 w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#FF1E42]/15 hover:bg-[#FF1E42]/25 text-[#FF4D6A] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Direct Gear Icon for Ajustes y Perfil */}
      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Ajustes y Perfil"
        title="Ajustes y Perfil"
        aria-pressed={isSettingsActive}
        className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
          isSettingsActive
            ? 'bg-gradient-to-br from-[#FF1E42]/25 to-[#9333EA]/30 border-[#FF4D6A]/60 text-white'
            : 'bg-white/[0.07] hover:bg-white/[0.13] border-white/10 text-white/80 hover:text-white'
        }`}
      >
        <Settings className="w-4 h-4" />
      </button>
    </div>
  );
}
