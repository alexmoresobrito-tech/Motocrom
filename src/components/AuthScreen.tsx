import { useState } from 'react';
import { Cloud, Eye, EyeOff, Lock, Mail, UserRound, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ensureSupabaseClient } from '../lib/supabase';

interface AuthScreenProps {
  onEnterGuest: () => void;
  onAuthSuccess?: () => void;
  onCloseModal?: () => void;
  isModal?: boolean;
}

type AuthMode = 'login' | 'register';

function GoogleLogoSvg() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (lower.includes('already registered') || lower.includes('user already')) {
    return 'Este correo ya está registrado. Prueba a iniciar sesión.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Debes confirmar tu correo electrónico antes de entrar.';
  }
  if (lower.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Demasiados intentos seguidos. Espera unos segundos e inténtalo de nuevo.';
  }
  return message || 'No se pudo completar la autenticación.';
}

export function AuthScreen({
  onEnterGuest,
  onAuthSuccess,
  onCloseModal,
  isModal = false,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    setIsSubmitting(true);
    try {
      const client = await ensureSupabaseClient();
      if (!client) {
        setErrorMsg(
          'Faltan las variables VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para iniciar sesión en la nube. Puedes usar "Entrar como invitado" mientras las configuras.'
        );
        return;
      }

      const trimmedEmail = email.trim();
      if (!trimmedEmail || password.length < 6) {
        setErrorMsg('Introduce un correo válido y una contraseña de al menos 6 caracteres.');
        return;
      }

      if (mode === 'login') {
        const { error } = await client.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMsg(translateAuthError(error.message));
        } else {
          onAuthSuccess?.();
        }
      } else {
        const { data, error } = await client.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) {
          setErrorMsg(translateAuthError(error.message));
        } else if (data.session) {
          onAuthSuccess?.();
        } else {
          setInfoMsg(
            'Cuenta creada. Revisa tu bandeja de entrada para confirmar tu correo e iniciar sesión.'
          );
          setMode('login');
        }
      }
    } catch {
      setErrorMsg('Error de conexión con Supabase. Inténtalo de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    setIsSubmitting(true);
    try {
      const client = await ensureSupabaseClient();
      if (!client) {
        setErrorMsg(
          'Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para usar Google OAuth, o entra como invitado.'
        );
        setIsSubmitting(false);
        return;
      }

      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) {
        setErrorMsg(translateAuthError(error.message));
        setIsSubmitting(false);
      }
    } catch {
      setErrorMsg('No se pudo iniciar el acceso con Google.');
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={
        isModal
          ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-lg px-4 py-6 overflow-y-auto'
          : 'min-h-dvh w-full flex flex-col items-center justify-center bg-[#09090D] bg-asphalt-grid px-4 py-8'
      }
      role={isModal ? 'dialog' : undefined}
      aria-modal={isModal ? true : undefined}
    >
      <div className="w-full max-w-md rounded-3xl bg-[#111119]/95 border border-white/[0.09] p-6 sm:p-8 shadow-2xl relative my-auto">
        {isModal && onCloseModal && (
          <button
            type="button"
            onClick={onCloseModal}
            aria-label="Cerrar"
            className="absolute top-4 right-4 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/[0.07] hover:bg-white/15 text-white/75"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF1E42] to-[#9333EA] p-[2px] shadow-lg shadow-[#FF1E42]/25 mb-3.5">
            <div className="w-full h-full rounded-[14px] bg-[#0B0B11] flex items-center justify-center">
              <img
                src="/icons/icon.svg"
                alt="MotoCromo"
                className="w-10 h-10 rounded-lg"
              />
            </div>
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
            MotoCromo
          </h1>
          <p className="text-xs sm:text-sm text-white/65 mt-1.5 leading-relaxed max-w-xs">
            Inicia sesión para guardar tus motos, nivel XP y logros en la nube y acceder desde cualquier móvil.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="mt-6 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0B11] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
            }}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Crear cuenta
          </button>
        </div>

        {/* Google OAuth CTA */}
        <button
          type="button"
          onClick={() => void handleGoogleLogin()}
          disabled={isSubmitting}
          className="mt-4 w-full min-h-[48px] px-4 py-3 rounded-xl bg-white text-[#0B0B11] hover:bg-white/90 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
        >
          <GoogleLogoSvg />
          <span>Continuar con Google</span>
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-white/35">
          <div className="flex-1 h-px bg-white/10" />
          <span>o con tu correo</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Email & Password Form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
          <label className="block">
            <span className="text-xs font-medium text-white/75 mb-1.5 block">
              Correo electrónico
            </span>
            <div className="relative">
              <Mail className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="piloto@motocromo.es"
                className="min-h-[46px] w-full rounded-xl bg-[#0B0B11] border border-white/12 pl-10 pr-3.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#FF1E42]"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-white/75 mb-1.5 block">
              Contraseña
            </span>
            <div className="relative">
              <Lock className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="min-h-[46px] w-full rounded-xl bg-[#0B0B11] border border-white/12 pl-10 pr-11 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#FF1E42]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-white/45 hover:text-white"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-[#FF1E42]/10 border border-[#FF1E42]/35 p-3 text-xs text-red-200 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-[#FF4D6A] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-3 text-xs text-emerald-200 flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FF1E42]/25 hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-60"
          >
            <Cloud className="w-4 h-4 shrink-0" />
            <span>
              {isSubmitting
                ? 'Conectando...'
                : mode === 'login'
                ? 'Entrar en mi cuenta'
                : 'Crear cuenta gratis'}
            </span>
          </button>
        </form>

        {/* Optional Guest Entry */}
        <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-col items-center gap-2 text-center">
          <button
            type="button"
            onClick={onEnterGuest}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-white/85 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <UserRound className="w-4 h-4 text-white/60 shrink-0" />
            <span>Entrar como invitado</span>
          </button>
          <p className="text-[11px] text-white/45 leading-relaxed">
            Como invitado los datos se guardan solo en este navegador. Recomendamos iniciar sesión para no perder tu garaje.
          </p>
        </div>
      </div>
    </div>
  );
}
