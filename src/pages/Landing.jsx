import { useRef, useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import { Link } from 'react-router-dom';

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_y0mfrer';
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_eisdvui';
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '-3vTsvPyg7FTWU1km';

const MENSAJES_SIMULADOS = [
  { text: 'root@itess-node:~# ./start_meowl.sh', color: 'text-primary-fixed' },
  { text: '[INFO] Inicializando núcleos de red neuronal...', color: 'text-zinc-400' },
  { text: '[OK] Conectando módulos de inteligencia...', color: 'text-tertiary-container' },
  { text: '[Meowl] Escuchando puerto 3000...', color: 'text-zinc-400' },
  { text: '[WARN] Intento de conexión no autorizada bloqueado.', color: 'text-error' },
  { text: '[Xio] Sincronizando base de datos...', color: 'text-zinc-400' },
  { text: '[OK] Sistemas 100% operativos.', color: 'text-tertiary-container' },
  { text: 'root@itess-node:~# pm2 flush', color: 'text-primary-fixed' },
  { text: '[INFO] Vaciando registros antiguos...', color: 'text-zinc-400' },
  { text: '[OK] Memoria caché liberada.', color: 'text-tertiary-container' },
];

const Landing = () => {
  // Lógica de EmailJS
  const form = useRef(null);
  const [status, setStatus] = useState('Enviar Mensaje');
  const [isSending, setIsSending] = useState(false);

  // Lógica de la consola animada
  const consoleContainerRef = useRef(null);
  const [logs, setLogs] = useState(() => [MENSAJES_SIMULADOS[0], MENSAJES_SIMULADOS[1]]);

  useEffect(() => {
    let index = 2;

    const interval = setInterval(() => {
      const nuevoMensaje = MENSAJES_SIMULADOS[index % MENSAJES_SIMULADOS.length];
      setLogs((prevLogs) => [...prevLogs, nuevoMensaje].slice(-15));
      index++;
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Auto-scroll únicamente dentro del contenedor de la consola
  useEffect(() => {
    const timer = setTimeout(() => {
      if (consoleContainerRef.current) {
        consoleContainerRef.current.scrollTo({
          top: consoleContainerRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [logs]);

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
    <main className="flex-grow pt-[80px]">
      {/* Hero Section */}
      <section className="relative py-16 md:py-xl px-4 md:px-8 bg-grid flex items-center justify-center min-h-[540px] md:min-h-[614px] border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-surface-dim/80 to-surface-dim z-0"></div>
        <div className="relative z-10 max-w-[1440px] mx-auto text-center flex flex-col items-center gap-md">
          <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest opacity-80">
            Niklan Web Ecosystem
          </span>
          <h1 className="font-h1 text-h1 text-on-surface max-w-3xl leading-tight">
            Donde el Código Encuentra el Hardware
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mt-sm">
            Ingeniería en desarrollo de bots impulsados por IA y soluciones precisas de mantenimiento para equipos de alto rendimiento en Salvatierra.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-md mt-lg w-full sm:w-auto justify-center">
            <Link
              to="/sandbox"
              className="bg-secondary-container text-white px-8 py-3 rounded font-label-caps uppercase transition-all duration-300 ease-out hover:bg-on-secondary-fixed hover:-translate-y-1 hover:scale-105 hover:glow-cyan inline-flex items-center justify-center"
            >
              Explorar Software
            </Link>
            <a
              href="#hardware"
              className="bg-transparent border border-outline text-on-surface px-8 py-3 rounded font-label-caps uppercase transition-all duration-300 ease-out hover:border-tertiary-container hover:text-tertiary-container hover:-translate-y-1 hover:scale-105 hover:glow-copper inline-flex items-center justify-center"
            >
              Servicios Técnicos
            </a>
          </div>
        </div>
      </section>

      {/* Two-Column Layout (Software vs Hardware) */}
      <section className="py-16 md:py-xl px-4 md:px-8 max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-grid-gutter">
          {/* Column 1: Software & AI */}
          <div id="software" className="flex flex-col gap-grid-gutter scroll-mt-24">
            <div className="flex items-center gap-sm mb-md">
              <span className="material-symbols-outlined text-primary-fixed">terminal</span>
              <h2 className="font-h2 text-h2 text-on-surface">Software & AI</h2>
            </div>

            <Link
              to="/juegos/meowl"
              className="block bg-surface-container-low border border-white/10 rounded-lg p-grid-gutter hover:border-primary-fixed/40 hover:glow-cyan relative overflow-hidden transition-all duration-300 group"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-fixed to-transparent opacity-30 group-hover:opacity-70"></div>
              <div className="flex justify-between items-start gap-2 mb-sm">
                <h3 className="font-h3 text-h3 text-on-surface group-hover:text-primary-fixed transition-colors">
                  Ecosistema Meowl & Xio
                </h3>
                <span className="bg-primary-fixed/10 text-primary-fixed font-label-caps px-2 py-1 rounded border border-primary-fixed/20 text-xs shrink-0">
                  Meowl Labs
                </span>
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant mb-4 opacity-90">
                Bots de IA modulares diseñados para automatización de tareas, economía, naciones y resolución de problemas complejos.
              </p>
              <div className="inline-flex items-center gap-1.5 text-xs font-label-caps uppercase text-primary-fixed">
                <span>Explorar Meowl Labs</span>
                <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </div>
            </Link>

            <div className="bg-surface-container-low border border-white/10 rounded-lg p-grid-gutter hover:border-primary-fixed/30 hover:glow-cyan relative overflow-hidden transition-all duration-300 group">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-fixed to-transparent opacity-30 group-hover:opacity-70"></div>
              <div className="flex justify-between items-start gap-2 mb-sm">
                <h3 className="font-h3 text-h3 text-on-surface">Arquitectura Linux</h3>
                <span className="bg-primary-fixed/10 text-primary-fixed font-label-caps px-2 py-1 rounded border border-primary-fixed/20 text-xs shrink-0">
                  Activo
                </span>
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant mb-md opacity-90">
                Despliegues robustos usando PM2 en entornos Linux para garantizar un tiempo de actividad continuo de los servicios.
              </p>
            </div>

            {/* Terminal Simulator */}
            <div className="bg-surface-container-lowest border border-zinc-800 rounded-lg p-sm font-mono text-xs text-on-surface-variant overflow-hidden mt-auto shadow-inner h-[180px] flex flex-col relative">
              <div className="flex gap-2 mb-2 border-b border-zinc-800 pb-2 sticky top-0 bg-surface-container-lowest z-10 shrink-0">
                <div className="w-3 h-3 rounded-full bg-error"></div>
                <div className="w-3 h-3 rounded-full bg-tertiary-fixed-dim"></div>
                <div className="w-3 h-3 rounded-full bg-primary-fixed"></div>
                <span className="ml-auto text-[10px] text-zinc-600 opacity-70">
                  Meowl_Console // Live
                </span>
              </div>

              <div
                ref={consoleContainerRef}
                className="flex flex-col gap-1 overflow-y-auto overflow-x-auto flex-grow pb-2 scroll-smooth"
              >
                {logs.map((log, index) => (
                  <code key={index} className={`whitespace-nowrap ${log.color}`}>
                    {log.text}
                  </code>
                ))}
              </div>
            </div>
          </div>

          {/* Column 2: Hardware Services */}
          <div id="hardware" className="flex flex-col gap-grid-gutter scroll-mt-24">
            <div className="flex items-center gap-sm mb-md">
              <span className="material-symbols-outlined text-tertiary-container">memory</span>
              <h2 className="font-h2 text-h2 text-on-surface">Servicios de Hardware</h2>
            </div>

            <div className="bg-surface-container-low border border-white/10 rounded-lg p-grid-gutter hover:border-tertiary-container/30 hover:glow-copper relative overflow-hidden transition-all duration-300 group">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-tertiary-container to-transparent opacity-30 group-hover:opacity-70"></div>
              <div className="flex justify-between items-start gap-2 mb-sm">
                <h3 className="font-h3 text-h3 text-on-surface">Mantenimiento de Laptops</h3>
                <span className="bg-zinc-800 text-on-surface font-label-caps px-2 py-1 rounded border border-zinc-700 text-xs shrink-0">
                  Salvatierra
                </span>
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant mb-md opacity-90">
                Limpieza profunda, cambio de pasta térmica de alto rendimiento y diagnósticos avanzados para estaciones de trabajo.
              </p>
            </div>

            <div className="bg-surface-container-low border border-white/10 rounded-lg p-grid-gutter hover:border-tertiary-container/30 hover:glow-copper relative overflow-hidden transition-all duration-300 group">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-tertiary-container to-transparent opacity-30 group-hover:opacity-70"></div>
              <div className="flex justify-between items-start gap-2 mb-sm">
                <h3 className="font-h3 text-h3 text-on-surface">Reparación de Móviles</h3>
                <span className="bg-zinc-800 text-on-surface font-label-caps px-2 py-1 rounded border border-zinc-700 text-xs shrink-0">
                  Local
                </span>
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant mb-md opacity-90">
                Sustitución de baterías, cambios de sistema operativo y solución a problemas críticos de hardware en smartphones.
              </p>
            </div>

            {/* Stats Banner */}
            <div className="group bg-surface-container-lowest border border-zinc-800 rounded-lg p-grid-gutter flex items-center justify-center min-h-[150px] relative mt-auto overflow-hidden">
              <div className="absolute inset-0 flex items-end justify-between px-4 pb-4 opacity-10 group-hover:opacity-30 transition-opacity duration-500">
                <div className="w-1 h-8 bg-tertiary-container"></div>
                <div className="w-1 h-12 bg-tertiary-container"></div>
                <div className="w-1 h-6 bg-tertiary-container"></div>
                <div className="w-1 h-16 bg-tertiary-container"></div>
                <div className="w-1 h-10 bg-tertiary-container"></div>
                <div className="w-1 h-14 bg-tertiary-container"></div>
                <div className="w-1 h-20 bg-tertiary-container"></div>
                <div className="w-1 h-8 bg-tertiary-container"></div>
              </div>
              <div className="z-10 flex flex-col items-center">
                <span className="font-h3 text-h3 text-tertiary-container">Especialista TIC</span>
                <span className="font-label-caps text-label-caps text-on-surface-variant opacity-80 uppercase mt-2">
                  Atención Garantizada
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section
        id="contacto"
        className="py-16 md:py-xl px-4 md:px-8 bg-surface-container border-t border-white/10 scroll-mt-20"
      >
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="font-h2 text-h2 text-on-surface mb-md">Contáctanos</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mb-lg max-w-lg mx-auto opacity-90">
            Inicia una consulta para desarrollo de software o solicita un diagnóstico de hardware.
          </p>

          <form ref={form} onSubmit={sendEmail} className="flex flex-col gap-6 text-left mt-8">
            <input
              className="w-full bg-white/5 border-0 border-b-2 border-white/20 text-white px-4 py-3 focus:ring-0 focus:border-primary-fixed focus:bg-white/10 transition-all placeholder:text-zinc-500 outline-none rounded-t-md"
              placeholder="Nombre completo"
              type="text"
              name="user_name"
              required
            />
            <input
              className="w-full bg-white/5 border-0 border-b-2 border-white/20 text-white px-4 py-3 focus:ring-0 focus:border-primary-fixed focus:bg-white/10 transition-all placeholder:text-zinc-500 outline-none rounded-t-md"
              placeholder="Correo Electrónico"
              type="email"
              name="user_email"
              required
            />
            <textarea
              className="w-full bg-white/5 border-0 border-b-2 border-white/20 text-white px-4 py-3 focus:ring-0 focus:border-primary-fixed focus:bg-white/10 transition-all placeholder:text-zinc-500 outline-none resize-none rounded-t-md"
              placeholder="Describe tu proyecto o problema técnico"
              name="message"
              rows="4"
              required
            ></textarea>

            <button
              className={`mt-4 bg-primary-fixed/10 border border-primary-fixed/50 text-primary-fixed px-8 py-3 rounded font-label-caps uppercase transition-all duration-300 self-start font-bold tracking-widest ${
                isSending
                  ? 'opacity-60 cursor-not-allowed'
                  : 'hover:bg-primary-fixed hover:text-surface-dim hover:-translate-y-1 hover:shadow-[0_0_15px_rgba(0,240,255,0.4)]'
              }`}
              type="submit"
              disabled={isSending}
            >
              {status}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
};

export default Landing;
