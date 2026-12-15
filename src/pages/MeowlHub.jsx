import { Link } from 'react-router-dom';
import { MEOWL_CATEGORIES, MEOWL_COMMANDS } from '../data/meowlCommands';

const HIGHLIGHTS = [
  {
    icon: 'menu_book',
    title: `${MEOWL_CATEGORIES.length} Categorías · ${MEOWL_COMMANDS.length} Comandos`,
    desc: 'Consulta sintaxis, alias y ejemplos listos para copiar desde cualquier celular o PC.',
  },
  {
    icon: 'link',
    title: 'Vinculación /vincular',
    desc: 'Conecta tu cuenta del bot con niklan.org mediante códigos temporales seguros.',
  },
  {
    icon: 'devices',
    title: 'Diseño Mobile-First',
    desc: 'Pensado para jugadores en WhatsApp y navegador sin desbordamientos ni menús rotos.',
  },
];

const MeowlHub = () => {
  return (
    <div className="min-h-screen bg-surface-dim pt-28 md:pt-32 px-4 md:px-8 pb-20 bg-grid overflow-x-hidden">
      <div className="max-w-[1280px] mx-auto">
        {/* Breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/juegos"
            className="text-primary-fixed hover:text-white inline-flex items-center gap-2 text-sm font-label-caps uppercase tracking-wider transition-colors"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span> Volver a Juegos
          </Link>

          <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            MEOWL LABS // HUB OFICIAL
          </div>
        </div>

        {/* Hero / Presentación de Meowl */}
        <section className="bg-surface-container-low border border-white/10 rounded-2xl p-6 sm:p-8 md:p-10 mb-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-fixed via-cyan-400/50 to-transparent"></div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="bg-primary-fixed/15 text-primary-fixed border border-primary-fixed/30 text-[11px] font-label-caps uppercase px-3 py-1 rounded-full">
                  Ecosistema Meowl & IA
                </span>
                <span className="bg-white/5 text-zinc-300 border border-white/10 text-[11px] font-mono px-3 py-1 rounded-full">
                  Bot + Portal Web
                </span>
              </div>

              <h1 className="font-h1 text-h1 text-white tracking-tight">Meowl Labs</h1>
              <p className="text-on-surface-variant text-sm sm:text-base md:text-lg leading-relaxed mt-4 max-w-2xl">
                Centro oficial de Meowl: un ecosistema interactivo con economía, tienda, naciones, casino, PvP, gobierno y utilidades multimedia. Consulta todos los comandos en segundos y prepara tu cuenta para vincularla con la web.
              </p>

              {/* CTA Principal hacia /help */}
              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <Link
                  to="/help"
                  className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-primary-fixed text-black font-label-caps uppercase text-xs font-bold px-6 py-3.5 rounded-lg hover:bg-white hover:shadow-[0_0_20px_rgba(0,240,255,0.35)] transition-all"
                >
                  <span className="material-symbols-outlined text-lg">terminal</span>
                  <span>Explorar Guía de Comandos (/help)</span>
                </Link>

                <a
                  href="#cuenta-meowl"
                  className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/5 border border-white/15 text-zinc-200 hover:border-primary-fixed hover:text-primary-fixed font-label-caps uppercase text-xs px-6 py-3.5 rounded-lg transition-all"
                >
                  <span className="material-symbols-outlined text-lg">key</span>
                  <span>Ver Vista Previa /vincular</span>
                </a>
              </div>
            </div>

            {/* Panel visual compacto */}
            <div className="lg:col-span-4">
              <div className="bg-surface-container-lowest border border-zinc-800 rounded-xl p-4 font-mono text-xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span className="text-zinc-500 text-[10px]">meowl@niklan:~</span>
                  <span className="text-emerald-400 text-[10px]">● ONLINE</span>
                </div>
                <p className="text-primary-fixed break-words">&gt; /help</p>
                <p className="text-zinc-400 break-words">
                  [Meowl] {MEOWL_COMMANDS.length} comandos en {MEOWL_CATEGORIES.length} categorías listos en niklan.org/help
                </p>
                <p className="text-tertiary-container break-words">&gt; /vincular MWL-XXXX</p>
                <p className="text-zinc-500 break-words">
                  [Fase 3] Vinculación web con Supabase + API Flask en camino.
                </p>
              </div>
            </div>
          </div>

          {/* 3 tarjetas resumen */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-8 border-t border-white/10">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="bg-surface-container-lowest/70 border border-white/5 rounded-xl p-4 flex items-start gap-3"
              >
                <span className="material-symbols-outlined text-primary-fixed text-xl shrink-0 mt-0.5">
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <h2 className="text-white font-bold text-sm">{item.title}</h2>
                  <p className="text-zinc-400 text-xs leading-relaxed mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECCIÓN CUENTA Y VINCULACIÓN (MAQUETA FASE 3) */}
        <section id="cuenta-meowl" className="scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 bg-tertiary-container/15 text-tertiary-container border border-tertiary-container/30 text-[11px] font-label-caps uppercase px-3 py-1 rounded-full mb-2">
                <span className="material-symbols-outlined text-sm">construction</span>
                Próximamente — Fase 3
              </div>
              <h2 className="font-h2 text-h2 text-white">Cuenta Niklan & Código /vincular</h2>
              <p className="text-zinc-400 text-sm mt-1">
                Vista previa interactiva del diseño móvil y escritorio. Los controles se habilitarán al conectar Supabase Auth y la API Flask.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            {/* Panel A: Maqueta de Inicio de Sesión / Registro */}
            <div className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-6 md:p-8 flex flex-col justify-between relative">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10 mb-6">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary-fixed">
                      account_circle
                    </span>
                    <h3 className="text-lg font-bold text-white">Acceso a tu Cuenta</h3>
                  </div>
                  <span className="text-[10px] font-mono uppercase text-tertiary-container bg-tertiary-container/10 border border-tertiary-container/25 px-2.5 py-1 rounded">
                    Fase 3
                  </span>
                </div>

                {/* Tabs visuales deshabilitadas */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-surface-container-lowest rounded-lg border border-white/5 mb-6">
                  <button
                    type="button"
                    disabled
                    className="min-h-[40px] rounded-md bg-primary-fixed/15 text-primary-fixed text-xs font-label-caps uppercase cursor-not-allowed"
                  >
                    Iniciar Sesión
                  </button>
                  <button
                    type="button"
                    disabled
                    className="min-h-[40px] rounded-md text-zinc-500 text-xs font-label-caps uppercase cursor-not-allowed"
                  >
                    Crear Cuenta
                  </button>
                </div>

                {/* Campos de Correo y Contraseña */}
                <div className="space-y-4 opacity-70">
                  <div>
                    <label
                      htmlFor="preview-email"
                      className="block text-xs font-label-caps uppercase text-zinc-400 mb-1.5"
                    >
                      Correo electrónico
                    </label>
                    <input
                      id="preview-email"
                      type="email"
                      disabled
                      placeholder="jugador@niklan.org"
                      className="w-full min-h-[44px] bg-surface-container-lowest border border-white/10 rounded-lg px-4 py-2.5 text-sm text-zinc-400 placeholder-zinc-600 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="preview-password"
                      className="block text-xs font-label-caps uppercase text-zinc-400 mb-1.5"
                    >
                      Contraseña
                    </label>
                    <input
                      id="preview-password"
                      type="password"
                      disabled
                      placeholder="••••••••••••"
                      className="w-full min-h-[44px] bg-surface-container-lowest border border-white/10 rounded-lg px-4 py-2.5 text-sm text-zinc-400 placeholder-zinc-600 cursor-not-allowed"
                    />
                  </div>

                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[46px] bg-primary-fixed/20 border border-primary-fixed/30 text-primary-fixed/70 rounded-lg font-label-caps uppercase text-xs font-bold flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-base">login</span>
                    <span>Entrar con Correo (Próximamente)</span>
                  </button>

                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-white/10"></div>
                    <span className="mx-3 text-[11px] text-zinc-500 uppercase font-mono">o</span>
                    <div className="flex-grow border-t border-white/10"></div>
                  </div>

                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[46px] bg-white/5 border border-white/10 text-zinc-400 rounded-lg text-xs font-semibold flex items-center justify-center gap-2.5 cursor-not-allowed"
                  >
                    <svg className="w-4 h-4 opacity-70 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z"
                      />
                    </svg>
                    <span>Continuar con Google (Próximamente)</span>
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-zinc-500 font-mono mt-6 pt-4 border-t border-white/5">
                Auth unificado vía Supabase (Email/Password + Google OAuth).
              </p>
            </div>

            {/* Panel B: Maqueta de Generador de Código /vincular */}
            <div className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-6 md:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10 mb-6">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary-fixed">vpn_key</span>
                    <h3 className="text-lg font-bold text-white">Vinculación con Meowl</h3>
                  </div>
                  <span className="text-[10px] font-mono uppercase text-zinc-400 bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                    Vista previa
                  </span>
                </div>

                {/* Estado de vinculación */}
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-white/5 flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-zinc-600 shrink-0"></span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-zinc-200 truncate">
                        Estado: Sin vincular
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        Inicia sesión en Fase 3 para emitir tu código
                      </div>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-zinc-600 shrink-0">lock</span>
                </div>

                {/* Caja de código temporal simulado */}
                <div className="p-4 sm:p-5 rounded-xl bg-black/50 border border-dashed border-primary-fixed/30 mb-5 opacity-75">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 mb-2">
                    <span>COMANDO TEMPORAL</span>
                    <span className="flex items-center gap-1 text-tertiary-container">
                      <span className="material-symbols-outlined text-xs">timer</span>
                      05:00
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <code className="font-mono text-base sm:text-lg font-bold text-primary-fixed tracking-wider break-all">
                      /vincular MWL-8492
                    </code>
                    <button
                      type="button"
                      disabled
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-zinc-400 text-xs font-label-caps uppercase inline-flex items-center justify-center gap-1.5 cursor-not-allowed shrink-0"
                    >
                      <span className="material-symbols-outlined text-sm">content_copy</span>
                      <span>Copiar</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled
                  className="w-full min-h-[46px] bg-secondary-container/40 border border-white/10 text-zinc-300 rounded-lg font-label-caps uppercase text-xs font-bold flex items-center justify-center gap-2 cursor-not-allowed mb-6"
                >
                  <span className="material-symbols-outlined text-base">autorenew</span>
                  <span>Generar Código Temporal (Fase 3)</span>
                </button>

                {/* Mini pasos de cómo funcionará */}
                <ol className="space-y-2.5 text-xs text-zinc-400">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-primary-fixed/15 text-primary-fixed font-mono text-[11px] flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span>Inicia sesión con tu cuenta de Niklan (correo o Google).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-primary-fixed/15 text-primary-fixed font-mono text-[11px] flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>Genera un código de un solo uso válido por 5 minutos.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-primary-fixed/15 text-primary-fixed font-mono text-[11px] flex items-center justify-center shrink-0">
                      3
                    </span>
                    <span>
                      Pega el comando <code className="text-primary-fixed">/vincular</code> en el chat de Meowl para sincronizar tu perfil.
                    </span>
                  </li>
                </ol>
              </div>

              <p className="text-[11px] text-zinc-500 font-mono mt-6 pt-4 border-t border-white/5">
                Validación JWT en API Flask (api.niklan.org vía Cloudflare Tunnel).
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default MeowlHub;
