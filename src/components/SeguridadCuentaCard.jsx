import { useState } from 'react';
import { guardarPasswordSeguridad, MeowlApiError } from '../services/meowlApi';

const formatUpdatedAt = (rawDate) => {
  if (!rawDate) return null;
  const normalized =
    typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(rawDate)
      ? `${rawDate.replace(' ', 'T')}Z`
      : rawDate;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
};

const SeguridadCuentaCard = ({
  accessToken,
  tienePasswordRecuperacion,
  recoveryUpdatedAt,
  requiresNewPassword = false,
  onUnauthorized,
  onPasswordSaved,
}) => {
  const [manualOpen, setManualOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isProtected = Boolean(tienePasswordRecuperacion) && !requiresNewPassword;
  const isFormOpen = manualOpen || requiresNewPassword;
  const formattedDate = formatUpdatedAt(recoveryUpdatedAt);

  const resetForm = () => {
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
    setErrorMsg('');
  };

  const handleToggleForm = () => {
    setErrorMsg('');
    setSuccessMsg('');
    if (isFormOpen && !requiresNewPassword) {
      resetForm();
      setManualOpen(false);
    } else {
      setManualOpen(true);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setErrorMsg('');
    setSuccessMsg('');

    if (password.trim().length === 0) {
      setErrorMsg('La contraseña no puede estar vacía ni contener solo espacios.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('La contraseña de respaldo debe tener al menos 8 caracteres.');
      return;
    }
    if (password.length > 128) {
      setErrorMsg('La contraseña de respaldo no puede superar los 128 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden. Verifica ambos campos.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await guardarPasswordSeguridad(accessToken, password);
      resetForm();
      setManualOpen(false);
      setSuccessMsg(
        res?.mensaje || 'Contraseña de respaldo guardada correctamente.'
      );
      onPasswordSaved?.();
    } catch (err) {
      if (err instanceof MeowlApiError) {
        if (err.status === 401) {
          await onUnauthorized();
          return;
        }
        if (err.code === 'SERVER_OFFLINE') {
          setErrorMsg('Servidor de Meowl fuera de línea por el momento. Intenta más tarde.');
          return;
        }
        if (err.status === 429) {
          setErrorMsg(
            err.retryAfter
              ? `Demasiados intentos seguidos. Espera ${err.retryAfter} segundos antes de volver a intentar.`
              : err.message
          );
          return;
        }
        setErrorMsg(err.message);
        return;
      }

      setErrorMsg('No se pudo guardar la contraseña de respaldo. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="security-heading"
      className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-portal-border">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`material-symbols-outlined text-[21px] shrink-0 ${
              isProtected ? 'text-portal-success' : 'text-amber-300'
            }`}
            aria-hidden="true"
          >
            {isProtected ? 'verified_user' : 'shield'}
          </span>
          <h2
            id="security-heading"
            className="font-display text-base font-bold text-portal-text truncate"
          >
            Seguridad de Cuenta
          </h2>
        </div>

        <span
          role="status"
          className={`font-portal-mono text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${
            isProtected
              ? 'text-portal-success bg-portal-success-bg border-portal-success-border'
              : 'text-amber-300 bg-amber-500/10 border-amber-500/30'
          }`}
        >
          {isProtected ? 'Protegida' : 'Sin clave de respaldo'}
        </span>
      </header>

      {requiresNewPassword && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-amber-200 text-xs sm:text-sm flex items-start gap-2.5"
        >
          <span
            className="material-symbols-outlined text-[18px] text-amber-300 shrink-0 mt-0.5"
            aria-hidden="true"
          >
            key
          </span>
          <span className="leading-relaxed">
            Recuperaste tu cuenta anterior correctamente. Configura ahora una nueva contraseña de respaldo de al menos 8 caracteres para proteger futuros cambios de cuenta.
          </span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="p-3 rounded-xl bg-portal-success-bg border border-portal-success-border text-portal-success text-xs sm:text-sm flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[17px] shrink-0 mt-0.5" aria-hidden="true">
            check_circle
          </span>
          <span>{successMsg}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <div className="flex flex-col gap-1 min-w-0">
          <p className="text-xs sm:text-sm text-portal-muted leading-relaxed">
            {isProtected
              ? 'Tu contraseña de respaldo te permite recuperar tu progreso en Meowl si alguna vez pierdes acceso a tu correo o cuenta actual.'
              : 'Configura una contraseña de respaldo para poder recuperar tu cuenta y progreso de Meowl si cambias de cuenta o pierdes acceso a tu correo.'}
          </p>
          {formattedDate && (
            <span className="font-portal-mono text-[11px] text-portal-muted">
              Última actualización: {formattedDate}
            </span>
          )}
        </div>

        {!requiresNewPassword && (
          <button
            type="button"
            onClick={handleToggleForm}
            className={`self-start sm:self-center shrink-0 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
              isFormOpen
                ? 'bg-portal-inner border-portal-inner-border text-portal-muted hover:text-portal-text'
                : isProtected
                  ? 'bg-portal-inner border-portal-inner-border text-portal-text hover:border-portal-accent hover:text-portal-accent'
                  : 'bg-portal-accent text-portal-on-accent border-portal-accent font-bold hover:opacity-90'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {isFormOpen ? 'close' : 'lock_reset'}
            </span>
            <span>
              {isFormOpen
                ? 'Cancelar'
                : isProtected
                  ? 'Actualizar contraseña de respaldo'
                  : 'Crear contraseña de respaldo'}
            </span>
          </button>
        )}
      </div>

      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-portal-inner border border-portal-inner-border rounded-xl p-4 flex flex-col gap-3.5 fade-in"
        >
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-portal-danger/10 border border-portal-danger/35 text-portal-danger text-xs flex items-start gap-2"
            >
              <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5 min-w-0">
              <label
                htmlFor="security-backup-password"
                className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-muted"
              >
                Nueva contraseña
              </label>
              <div className="relative">
                <input
                  id="security-backup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  className="w-full min-h-[42px] bg-portal-bg border border-portal-inner-border rounded-lg pl-3.5 pr-10 py-2 text-sm text-portal-text placeholder:text-portal-muted focus:outline-none focus:border-portal-accent transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded text-portal-muted hover:text-portal-text flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 min-w-0">
              <label
                htmlFor="security-backup-confirm"
                className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-muted"
              >
                Confirmar contraseña
              </label>
              <div className="relative">
                <input
                  id="security-backup-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la contraseña"
                  className="w-full min-h-[42px] bg-portal-bg border border-portal-inner-border rounded-lg pl-3.5 pr-10 py-2 text-sm text-portal-text placeholder:text-portal-muted focus:outline-none focus:border-portal-accent transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded text-portal-muted hover:text-portal-text flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showConfirm ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] text-portal-muted">
              Entre 8 y 128 caracteres (no solo espacios).
            </span>
            <button
              type="submit"
              disabled={submitting}
              className={`min-h-[42px] px-4 py-2 rounded-lg bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center justify-center gap-2 transition-opacity ${
                submitting ? 'opacity-60 cursor-wait' : 'hover:opacity-90'
              }`}
            >
              {submitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-portal-on-accent/30 border-t-portal-on-accent rounded-full animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    save
                  </span>
                  <span>
                    {isProtected ? 'Guardar nueva contraseña' : 'Guardar contraseña de respaldo'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

export default SeguridadCuentaCard;
