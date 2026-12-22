import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';

const resolveReturnPath = (from) => {
  if (typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && from !== '/login') {
    return from;
  }
  return '/perfil';
};

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = resolveReturnPath(location.state?.from);
  const {
    user,
    loading: authLoading,
    isConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
  } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  if (!authLoading && user) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setErrorMsg('');
    setInfoMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Ingresa tu correo electrónico.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await signInWithEmail(cleanEmail, password);
        if (!res.ok) {
          setErrorMsg(res.error);
        } else {
          navigate(redirectTarget, { replace: true });
        }
      } else {
        const res = await signUpWithEmail(cleanEmail, password);
        if (!res.ok) {
          setErrorMsg(res.error);
        } else {
          setPassword('');
          if (res.requiresConfirmation) {
            setInfoMsg(res.message);
            setMode('login');
          } else {
            navigate(redirectTarget, { replace: true });
          }
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    if (googleSubmitting) return;
    setErrorMsg('');
    setInfoMsg('');
    setGoogleSubmitting(true);

    const res = await signInWithGoogle();
    if (!res.ok) {
      setErrorMsg(res.error);
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-dim pt-24 md:pt-28 pb-16 px-4 bg-grid flex items-center justify-center overflow-x-hidden">
      <div className="w-full max-w-md">
        <div className="bg-surface-container-low border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">
          {/* Encabezado limpio */}
          <div className="text-center mb-6">
            <img
              src="/niklanlogo.png"
              alt="Niklan"
              className="h-11 w-auto mx-auto mb-3 object-contain"
            />
            <h1 className="text-2xl font-black text-white tracking-tight">
              {mode === 'login' ? 'Inicia sesión en Niklan' : 'Crea tu cuenta Niklan'}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1.5">
              Un solo acceso para tu perfil, Meowl y próximos proyectos.
            </p>
          </div>

          {authLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-zinc-400">
              <div className="w-7 h-7 border-2 border-white/10 border-t-primary-fixed rounded-full animate-spin"></div>
              <span className="text-xs">Cargando...</span>
            </div>
          ) : !isConfigured ? (
            <div className="p-4 rounded-xl bg-error/10 border border-error/30 text-sm text-error text-center">
              El acceso está temporalmente no disponible. Intenta más tarde.
            </div>
          ) : (
            <>
              {/* 1. Botón principal destacado: Google */}
              <button
                type="button"
                onClick={handleGoogle}
                disabled={submitting || googleSubmitting}
                className={`w-full min-h-[48px] bg-white text-zinc-950 rounded-xl text-sm font-bold flex items-center justify-center gap-3 transition-all ${
                  googleSubmitting
                    ? 'opacity-70 cursor-wait'
                    : 'hover:bg-zinc-100 hover:shadow-[0_0_20px_rgba(255,255,255,0.18)]'
                }`}
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.73 2.9c2.18-2.01 3.69-4.97 3.69-8.72z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.73-2.9c-.98.66-2.23 1.06-3.55 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                </svg>
                <span>
                  {googleSubmitting ? 'Redirigiendo a Google...' : 'Continuar con Google'}
                </span>
              </button>

              {/* Separador discreto */}
              <div className="relative flex items-center my-5">
                <div className="flex-grow border-t border-white/10"></div>
                <span className="mx-3 text-[11px] text-zinc-500 uppercase tracking-wider">
                  o con tu correo
                </span>
                <div className="flex-grow border-t border-white/10"></div>
              </div>

              {/* Cambio limpio entre Iniciar sesión y Crear cuenta */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-surface-container-lowest rounded-xl border border-white/10 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-label-caps uppercase transition-all ${
                    mode === 'login'
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-label-caps uppercase transition-all ${
                    mode === 'register'
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Crear cuenta
                </button>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="mb-4 p-3 rounded-xl bg-error/10 border border-error/35 text-error text-xs sm:text-sm flex items-start gap-2"
                >
                  <span className="material-symbols-outlined text-base shrink-0 mt-0.5">error</span>
                  <span>{errorMsg}</span>
                </div>
              )}

              {infoMsg && (
                <div
                  role="status"
                  className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-emerald-300 text-xs sm:text-sm flex items-start gap-2"
                >
                  <span className="material-symbols-outlined text-base shrink-0 mt-0.5">
                    mark_email_read
                  </span>
                  <span>{infoMsg}</span>
                </div>
              )}

              {/* 2. Formulario de Correo y Contraseña */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-label-caps uppercase text-zinc-400 mb-1.5"
                  >
                    Correo electrónico
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@ejemplo.com"
                    className="w-full min-h-[44px] bg-surface-container-lowest border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary-fixed transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-label-caps uppercase text-zinc-400 mb-1.5"
                  >
                    Contraseña
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full min-h-[44px] bg-surface-container-lowest border border-white/15 rounded-xl pl-4 pr-11 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary-fixed transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || googleSubmitting}
                  className={`w-full min-h-[46px] bg-primary-fixed/15 border border-primary-fixed/45 text-primary-fixed rounded-xl font-label-caps uppercase text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    submitting || googleSubmitting
                      ? 'opacity-60 cursor-wait'
                      : 'hover:bg-primary-fixed hover:text-black'
                  }`}
                >
                  {submitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin"></span>
                      <span>{mode === 'login' ? 'Entrando...' : 'Creando cuenta...'}</span>
                    </>
                  ) : (
                    <span>{mode === 'login' ? 'Entrar con correo' : 'Crear cuenta'}</span>
                  )}
                </button>
              </form>
            </>
          )}
        </div>

        <div className="mt-5 text-center">
          <Link
            to="/juegos/meowl"
            className="text-xs text-zinc-500 hover:text-primary-fixed inline-flex items-center gap-1 transition-colors"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            <span>Volver a Meowl</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
