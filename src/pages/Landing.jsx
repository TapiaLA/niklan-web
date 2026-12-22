import { useRef, useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import { usePageMeta } from '../hooks/usePageMeta';
import LiveTelemetryTerminal from '../components/LiveTelemetryTerminal';
import Footer from '../components/Footer';

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_y0mfrer';
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_eisdvui';
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '-3vTsvPyg7FTWU1km';

const HERO_SLIDES = [
  {
    src: '/hero/hero-software.jpg',
    label: 'Software & Meowl RPG',
    alt: 'Entorno de desarrollo de software e ingeniería Niklan',
  },
  {
    src: '/hero/hero-hardware.jpg',
    label: 'Hardware & Diagnóstico',
    alt: 'Mantenimiento y soporte técnico de hardware en Salvatierra',
  },
  {
    src: '/hero/hero-infra.jpg',
    label: 'Infraestructura & Redes',
    alt: 'Infraestructura Linux, servidores y redes locales Niklan',
  },
];

const ECOSYSTEM_CARDS = [
  {
    to: '/juegos/meowl',
    icon: 'smart_toy',
    badge: 'Bot RPG',
    title: 'Meowl RPG',
    desc: 'Economía, naciones, inventario y misiones en WhatsApp sincronizados con tu panel web.',
  },
  {
    to: '/catalogos',
    icon: 'public',
    badge: 'En vivo',
    title: 'Catálogos del Mundo',
    desc: 'Consulta naciones soberanas, mercado negro, tienda VIP, propiedades y subastas abiertas.',
  },
  {
    to: '/sandbox',
    icon: 'school',
    badge: 'Laboratorio',
    title: 'Proyectos ITESS',
    desc: 'Software indie, emuladores y prototipos académicos con demos y repositorios públicos.',
  },
  {
    to: '/manuales',
    icon: 'menu_book',
    badge: 'Guías PDF',
    title: 'Manuales Técnicos',
    desc: 'Documentación paso a paso de automatización industrial, entornos Linux y soporte.',
  },
];

const HARDWARE_SERVICES = [
  {
    icon: 'troubleshoot',
    title: 'Diagnóstico preciso',
    desc: 'Detección de fallas de energía, almacenamiento, memoria y sistema operativo en laptops y PCs.',
  },
  {
    icon: 'build',
    title: 'Mantenimiento preventivo',
    desc: 'Limpieza profunda, cambio de pasta térmica de alto rendimiento y optimización térmica.',
  },
  {
    icon: 'lan',
    title: 'Redes e infraestructura',
    desc: 'Configuración de redes locales, nodos Linux y puesta a punto de estaciones de trabajo.',
  },
];

const Landing = () => {
  usePageMeta({
    title: 'Niklan (niklan.org) — Software Indie, Meowl RPG y Servicios de Hardware',
    description:
      'Niklan (niklan.org): software indie, bot Meowl RPG para WhatsApp, manuales técnicos y servicios de diagnóstico, mantenimiento de hardware y redes en Salvatierra, Guanajuato.',
    canonicalPath: '/',
  });

  const { user } = useAuth();
  const isAuthenticated = Boolean(user);

  // Hero crossfade state (respeta prefers-reduced-motion)
  const [activeSlide, setActiveSlide] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const mediaQuery =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (mediaQuery?.matches) return undefined;

    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7000);

    return () => clearInterval(interval);
  }, []);

  // Lógica intacta de EmailJS
  const form = useRef(null);
  const [status, setStatus] = useState('Enviar Mensaje');
  const [isSending, setIsSending] = useState(false);

  const sendEmail = (e) => {
    e.preventDefault();
    if (isSending) return;

    setIsSending(true);
    setStatus('Enviando...');

    emailjs
      .sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form.current, EMAILJS_PUBLIC_KEY)
      .then(
        () => {
          setStatus('¡Mensaje Enviado con Éxito!');
          form.current.reset();
          setTimeout(() => {
            setStatus('Enviar Mensaje');
            setIsSending(false);
          }, 3000);
        },
        (error) => {
          setStatus('Error al enviar');
          console.error('EmailJS error:', error?.text || error);
          setTimeout(() => {
            setStatus('Enviar Mensaje');
            setIsSending(false);
          }, 3000);
        }
      );
  };

  return (
    <div className="min-h-screen bg-portal-bg text-portal-text font-portal-body antialiased selection:bg-portal-accent selection:text-portal-on-accent flex flex-col">
      {/* =====================================================================
          NAVBAR MINIMALISTA FIJA (SOLO PARA /)
         ===================================================================== */}
      <header className="fixed top-0 inset-x-0 z-50 bg-[#0D0E10]/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo izquierda */}
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
          >
            <span className="w-9 h-9 rounded-lg bg-portal-surface border border-portal-border flex items-center justify-center">
              <img
                src="/niklanlogo.png"
                alt="Logo Niklan"
                className="h-5 w-auto object-contain"
              />
            </span>
            <span className="font-display font-bold text-lg tracking-wider text-portal-text uppercase">
              NIKLAN
            </span>
          </Link>

          {/* 3 enlaces centrados (escritorio) */}
          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7">
            <a
              href="#ecosistema"
              className="text-sm text-portal-muted hover:text-portal-text transition-colors"
            >
              Ecosistema
            </a>
            <a
              href="#hardware"
              className="text-sm text-portal-muted hover:text-portal-text transition-colors"
            >
              Hardware
            </a>
            <a
              href="#contacto"
              className="text-sm text-portal-muted hover:text-portal-text transition-colors"
            >
              Contacto
            </a>
          </nav>

          {/* 2 botones a la derecha (escritorio) */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <Link
              to="/juegos/meowl"
              className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-surface border border-portal-border hover:border-portal-accent/60 text-portal-text text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Explorar panel</span>
            </Link>
            <Link
              to={isAuthenticated ? '/perfil' : '/login'}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {isAuthenticated ? 'space_dashboard' : 'login'}
              </span>
              <span>{isAuthenticated ? 'Ir a mi panel' : 'Iniciar sesión'}</span>
            </Link>
          </div>

          {/* Controles compactos móvil */}
          <div className="flex md:hidden items-center gap-2">
            <Link
              to={isAuthenticated ? '/perfil' : '/login'}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1"
            >
              <span>{isAuthenticated ? 'Mi panel' : 'Entrar'}</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-portal-surface border border-portal-border text-portal-accent"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Menú desplegable móvil */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/5 bg-[#0D0E10]/95 backdrop-blur-md px-4 py-4 flex flex-col gap-2">
            <a
              href="#ecosistema"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl text-sm text-portal-text hover:bg-portal-surface"
            >
              Ecosistema
            </a>
            <a
              href="#hardware"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl text-sm text-portal-text hover:bg-portal-surface"
            >
              Hardware
            </a>
            <a
              href="#contacto"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl text-sm text-portal-text hover:bg-portal-surface"
            >
              Contacto
            </a>
            <div className="pt-2 mt-1 border-t border-portal-border flex flex-col gap-2">
              <Link
                to="/juegos/meowl"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-portal-surface border border-portal-border text-portal-text text-sm font-medium inline-flex items-center justify-center gap-2"
              >
                <span>Explorar panel</span>
              </Link>
              <Link
                to={isAuthenticated ? '/perfil' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <span>{isAuthenticated ? 'Ir a mi panel' : 'Iniciar sesión'}</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-grow basis-auto w-full min-w-0">
        {/* ===================================================================
            HERO CON FONDO ROTATIVO DIFUMINADO (CROSSFADE 1000ms / 7s)
           =================================================================== */}
        <section className="relative min-h-[560px] sm:min-h-[620px] pt-28 pb-20 px-4 sm:px-6 flex items-center justify-center overflow-hidden">
          {/* Capas absolutas de fondo rotativo */}
          <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
            {HERO_SLIDES.map((slide, index) => (
              <img
                key={slide.src}
                src={slide.src}
                alt={slide.alt}
                className={`absolute inset-0 w-full h-full object-cover blur-[2px] scale-105 transition-opacity duration-1000 ease-in-out ${
                  index === activeSlide ? 'opacity-100' : 'opacity-0'
                }`}
              />
            ))}
            {/* Velo oscuro + degradado inferior hacia #0D0E10 */}
            <div className="absolute inset-0 bg-[#0D0E10]/70" />
            <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0D0E10] via-[#0D0E10]/85 to-transparent" />
          </div>

          {/* Contenido del Hero */}
          <div className="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center gap-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-portal-surface/80 border border-portal-border backdrop-blur-sm font-portal-mono text-[11px] uppercase tracking-wider text-portal-accent">
              <span className="w-1.5 h-1.5 rounded-full bg-portal-accent animate-pulse" />
              Niklan · Salvatierra, Guanajuato
            </span>

            <h1 className="font-display font-bold text-3xl sm:text-5xl lg:text-[54px] text-portal-text tracking-tight leading-[1.1] max-w-3xl">
              Software Indie, Meowl RPG y Soporte Técnico de Precisión
            </h1>

            <p className="text-sm sm:text-base text-portal-text/80 max-w-2xl leading-relaxed">
              Desarrollo de bots y aplicaciones web, documentación técnica y mantenimiento de
              hardware reunidos en un solo portal.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto pt-2">
              <Link
                to={isAuthenticated ? '/perfil' : '/login'}
                className="min-h-[48px] px-7 py-3 rounded-xl bg-portal-accent text-portal-on-accent font-display text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  {isAuthenticated ? 'space_dashboard' : 'login'}
                </span>
                <span>{isAuthenticated ? 'Ir a mi panel' : 'Iniciar sesión'}</span>
              </Link>

              <Link
                to="/juegos/meowl"
                className="min-h-[48px] px-7 py-3 rounded-xl bg-portal-surface/80 backdrop-blur-sm border border-portal-border hover:border-portal-accent text-portal-text font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Explorar panel</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>

            {/* Indicadores discretos del slide activo */}
            <div
              className="flex items-center gap-2 pt-5"
              role="group"
              aria-label="Cambiar vista de fondo"
            >
              {HERO_SLIDES.map((slide, index) => {
                const isCurrent = index === activeSlide;
                return (
                  <button
                    key={slide.src}
                    type="button"
                    onClick={() => setActiveSlide(index)}
                    aria-label={`Ver fondo: ${slide.label}`}
                    aria-pressed={isCurrent}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isCurrent
                        ? 'w-7 bg-portal-accent'
                        : 'w-2 bg-white/30 hover:bg-white/55'
                    }`}
                  />
                );
              })}
              <span className="ml-2 font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted hidden sm:inline">
                {HERO_SLIDES[activeSlide].label}
              </span>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECCIÓN ECOSISTEMA (TARJETAS PORTAL-* CON ENLACE DIRECTO AL PANEL)
           =================================================================== */}
        <section
          id="ecosistema"
          className="h-auto min-w-0 py-14 sm:py-16 px-4 sm:px-6 max-w-6xl mx-auto scroll-mt-20"
        >
          <div id="software" className="scroll-mt-24" />
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-1.5">
              <span className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-accent">
                Ecosistema Digital
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-portal-text">
                Entra directo al panel de Niklan
              </h2>
            </div>
            <Link
              to="/juegos/meowl"
              className="text-xs font-medium text-portal-accent hover:underline inline-flex items-center gap-1 w-fit"
            >
              <span>Abrir portal completo</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chevron_right
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ECOSYSTEM_CARDS.map((card) => (
              <Link
                key={card.to}
                to={card.to}
                className="h-auto min-w-0 bg-portal-surface border border-portal-border hover:border-portal-accent/60 rounded-2xl p-5 flex flex-col gap-3 transition-colors group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-10 h-10 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-accent flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {card.icon}
                    </span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-portal-inner border border-portal-inner-border font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                    {card.badge}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <h3 className="font-display font-bold text-base text-portal-text group-hover:text-portal-accent transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-xs text-portal-muted leading-relaxed">{card.desc}</p>
                </div>

                <div className="pt-1 inline-flex items-center gap-1 text-xs font-medium text-portal-accent">
                  <span>Abrir</span>
                  <span
                    className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ===================================================================
            TERMINAL DE TELEMETRÍA REAL EN VIVO
           =================================================================== */}
        <section className="h-auto min-w-0 pb-14 sm:pb-16 px-4 sm:px-6 max-w-6xl mx-auto">
          <div className="flex flex-col gap-1.5 mb-5">
            <span className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-accent">
              Estado de Infraestructura
            </span>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-portal-text">
              Telemetría en vivo de Meowl
            </h2>
          </div>

          <LiveTelemetryTerminal />
        </section>

        {/* ===================================================================
            SECCIÓN HARDWARE EN SALVATIERRA
           =================================================================== */}
        <section
          id="hardware"
          className="h-auto min-w-0 py-14 sm:py-16 px-4 sm:px-6 max-w-6xl mx-auto border-t border-portal-border scroll-mt-20"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-1.5">
              <span className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-accent">
                Soporte Local · Salvatierra, Gto.
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-portal-text">
                Servicios de Hardware
              </h2>
            </div>
            <a
              href="#contacto"
              className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-surface border border-portal-border hover:border-portal-accent text-portal-text text-xs font-medium inline-flex items-center gap-1.5 w-fit transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] text-portal-accent" aria-hidden="true">
                support_agent
              </span>
              <span>Solicitar diagnóstico</span>
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {HARDWARE_SERVICES.map((service) => (
              <div
                key={service.title}
                className="h-auto min-w-0 bg-portal-surface border border-portal-border rounded-2xl p-5 flex flex-col gap-3"
              >
                <span className="w-10 h-10 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-accent flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {service.icon}
                  </span>
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-display font-bold text-base text-portal-text">
                    {service.title}
                  </h3>
                  <p className="text-xs text-portal-muted leading-relaxed">{service.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ===================================================================
            SECCIÓN CONTÁCTANOS (EMAILJS 100% INTACTO, ESTILO PORTAL-*)
           =================================================================== */}
        <section
          id="contacto"
          className="h-auto min-w-0 py-14 sm:py-16 px-4 sm:px-6 border-t border-portal-border bg-portal-sidebar/40 scroll-mt-20"
        >
          <div className="max-w-2xl mx-auto">
            <div className="flex flex-col gap-1.5 text-center mb-8">
              <span className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-accent">
                Contacto Directo
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-portal-text">
                Contáctanos
              </h2>
              <p className="text-sm text-portal-muted max-w-lg mx-auto">
                Inicia una consulta para desarrollo de software o solicita un diagnóstico de
                hardware en Salvatierra.
              </p>
            </div>

            <div className="h-auto min-w-0 bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-7">
              <form ref={form} onSubmit={sendEmail} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-name"
                    className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-muted"
                  >
                    Nombre completo
                  </label>
                  <input
                    id="contact-name"
                    className="w-full min-h-[44px] bg-portal-inner border border-portal-inner-border rounded-xl px-4 py-2.5 text-sm text-portal-text placeholder:text-portal-muted/70 focus:outline-none focus:border-portal-accent transition-colors"
                    placeholder="Tu nombre"
                    type="text"
                    name="user_name"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-email"
                    className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-muted"
                  >
                    Correo electrónico
                  </label>
                  <input
                    id="contact-email"
                    className="w-full min-h-[44px] bg-portal-inner border border-portal-inner-border rounded-xl px-4 py-2.5 text-sm text-portal-text placeholder:text-portal-muted/70 focus:outline-none focus:border-portal-accent transition-colors"
                    placeholder="nombre@ejemplo.com"
                    type="email"
                    name="user_email"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-message"
                    className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-muted"
                  >
                    Mensaje
                  </label>
                  <textarea
                    id="contact-message"
                    className="w-full bg-portal-inner border border-portal-inner-border rounded-xl px-4 py-3 text-sm text-portal-text placeholder:text-portal-muted/70 focus:outline-none focus:border-portal-accent transition-colors resize-none"
                    placeholder="Describe tu proyecto o problema técnico"
                    name="message"
                    rows="4"
                    required
                  />
                </div>

                <button
                  className={`mt-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-portal-accent text-portal-on-accent font-display text-sm font-bold inline-flex items-center justify-center gap-2 transition-opacity self-start ${
                    isSending ? 'opacity-60 cursor-not-allowed' : 'hover:opacity-90'
                  }`}
                  type="submit"
                  disabled={isSending}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    send
                  </span>
                  <span>{status}</span>
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Landing;
