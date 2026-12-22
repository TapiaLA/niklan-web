import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';

const Arts = () => {
  usePageMeta({
    title: 'Niklan Arts Gallery — Ingeniería Visual y Diseños Steam (niklan.org)',
    description:
      'Galería de arte digital, animaciones y assets visuales de Niklan Arts para perfiles de Steam y ecosistemas digitales.',
    canonicalPath: '/arts',
  });

  const [selectedImage, setSelectedImage] = useState(null);
  const closeModal = () => setSelectedImage(null);

  useEffect(() => {
    if (!selectedImage) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedImage(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImage]);

  return (
    <div className="h-auto min-w-0 py-6 lg:py-8 relative overflow-hidden flex flex-col">
      {/* --- CONTENIDO PRINCIPAL --- */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Encabezado Galería */}
        <div className="text-center mb-10 md:mb-16">
          <h1 className="font-h1 text-4xl md:text-5xl text-white mb-4 tracking-wider drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">
            Niklan Arts Gallery
          </h1>
          <p className="text-zinc-400 text-base md:text-lg">
            Repositorio de ingeniería visual para ecosistemas digitales
          </p>
        </div>

        {/* Tarjeta de Deus Corruptus */}
        <div className="bg-[#161b22] border border-zinc-800 rounded-2xl p-6 md:p-8 lg:p-12 shadow-2xl hover:border-green-500/30 hover:shadow-[0_0_40px_rgba(34,197,94,0.15)] transition-all duration-500">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 flex justify-center lg:justify-start items-center">
              <div className="flex gap-1 md:gap-[4px] bg-black p-2 md:p-3 rounded-xl border border-zinc-800 shadow-2xl w-full max-w-[450px]">
                {/* GIF Principal (Proporción exacta 5.06 respecto al lateral) */}
                <div style={{ flex: 5.06 }} className="flex flex-col">
                  <img
                    src="/deus_corruptus_506.gif"
                    alt="Deus Corruptus Main"
                    className="w-full h-full object-cover rounded-l cursor-zoom-in hover:scale-[1.01] transition-transform duration-300 shadow-lg border border-zinc-800/80"
                    onClick={() => setSelectedImage('/deus_corruptus_506.gif')}
                  />
                </div>

                {/* GIF Lateral */}
                <div style={{ flex: 1 }} className="flex flex-col">
                  <img
                    src="/deus_corruptus_100.gif"
                    alt="Deus Corruptus Side"
                    className="w-full h-full object-cover rounded-r cursor-zoom-in hover:scale-[1.02] transition-transform duration-300 shadow-lg border border-zinc-800/80"
                    onClick={() => setSelectedImage('/deus_corruptus_100.gif')}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-center items-center lg:items-start text-center lg:text-left">
              <h2 className="font-h2 text-3xl md:text-4xl text-white mb-4">Deus Corruptus</h2>
              <p className="text-zinc-400 mb-6 text-sm leading-relaxed max-w-md">
                Diseño optimizado para perfiles de Steam nivel 10+. Incluye 150 cuadros de animación con efectos de niebla y glitch procedural.
              </p>

              <div className="flex flex-wrap justify-center lg:justify-start gap-3 mb-8">
                <span className="bg-black/50 text-green-500 font-mono px-3 py-1 rounded border border-zinc-800 text-xs">
                  20 FPS
                </span>
                <span className="bg-black/50 text-green-500 font-mono px-3 py-1 rounded border border-zinc-800 text-xs">
                  H.264 Source
                </span>
              </div>

              <div className="flex flex-col gap-4 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    alert(
                      '⚙️ SISTEMA EN MANTENIMIENTO ⚙️\n\nPronto estará disponible la adquisición de la versión premium. ¡Estamos trabajando en ello!'
                    );
                  }}
                  className="flex items-center justify-center gap-2 bg-green-600/10 border border-green-500 text-green-500 px-6 py-3 rounded font-bold uppercase hover:bg-green-500 hover:text-black transition-all duration-300 shadow-[0_0_15px_rgba(34,197,94,0.2)]"
                >
                  <span className="material-symbols-outlined">diamond</span>
                  Obtener Versión Premium
                </button>

                <a
                  href="/deus_corruptus_bundle.zip"
                  download
                  className="flex items-center justify-center gap-2 bg-white/5 border border-zinc-700 text-white px-6 py-3 rounded font-bold uppercase hover:bg-white/10 transition-all duration-300"
                >
                  <span className="material-symbols-outlined">download</span>
                  Descargar Free Assets
                </a>

                <a
                  href="https://www.deviantart.com/anletara"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-transparent text-zinc-500 px-6 py-3 rounded uppercase hover:text-white transition-colors text-sm mt-2"
                >
                  <span className="material-symbols-outlined text-sm">brush</span>
                  Ver en DeviantArt
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* --- BASE DE CONOCIMIENTO (FAQ) --- */}
        <section className="mt-24 md:mt-32 mb-20 max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-h2 text-3xl md:text-4xl text-green-500 mb-2 tracking-widest uppercase font-bold">
              Base de Conocimiento
            </h2>
            <p className="text-zinc-400">Protocolos de sistema y resolución de dudas</p>
          </div>

          <div className="space-y-2">
            <details className="group border-b border-zinc-800 pb-4 pt-4 cursor-pointer">
              <summary className="flex items-center text-white font-medium list-none">
                <span className="material-symbols-outlined text-green-500 mr-4">
                  cloud_download
                </span>
                ¿Cómo recibo el producto?
                <span className="ml-auto material-symbols-outlined text-zinc-600 group-open:rotate-180 transition-transform">
                  expand_more
                </span>
              </summary>
              <p className="mt-4 text-zinc-400 text-sm pl-10 leading-relaxed">
                El sistema es automático. Al confirmarse el pago, el botón de compra cambiará a verde y podrás descargar tus archivos inmediatamente desde tu Perfil.
              </p>
            </details>

            <details className="group border-b border-zinc-800 pb-4 pt-4 cursor-pointer">
              <summary className="flex items-center text-white font-medium list-none">
                <span className="material-symbols-outlined text-green-500 mr-4">
                  sports_esports
                </span>
                ¿Funciona en Steam?
                <span className="ml-auto material-symbols-outlined text-zinc-600 group-open:rotate-180 transition-transform">
                  expand_more
                </span>
              </summary>
              <p className="mt-4 text-zinc-400 text-sm pl-10 leading-relaxed">
                Afirmativo. Los diseños están renderizados a 506px (Central) y 100px (Lateral) para encajar perfectamente en el expositor de arte de Steam (Nivel 10+ requerido).
              </p>
            </details>

            <details className="group border-b border-zinc-800 pb-4 pt-4 cursor-pointer">
              <summary className="flex items-center text-white font-medium list-none">
                <span className="material-symbols-outlined text-green-500 mr-4">verified_user</span>
                ¿Es seguro el pago?
                <span className="ml-auto material-symbols-outlined text-zinc-600 group-open:rotate-180 transition-transform">
                  expand_more
                </span>
              </summary>
              <p className="mt-4 text-zinc-400 text-sm pl-10 leading-relaxed">
                Usamos Stripe, el estándar mundial de pagos. Nosotros no vemos ni guardamos los datos de tu tarjeta.
              </p>
            </details>
          </div>
        </section>

        {/* --- INICIAR TRANSMISIÓN (CONTACTO) --- */}
        <section className="mt-20 mb-16 border-t border-zinc-800 pt-16 md:pt-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-5xl mx-auto">
            {/* Info de contacto */}
            <div className="flex flex-col justify-center">
              <h2 className="font-h2 text-3xl md:text-4xl text-red-600 mb-4 tracking-widest uppercase font-bold">
                Iniciar Transmisión
              </h2>
              <p className="text-zinc-400 mb-10">
                Si tienes un proyecto personalizado o encontraste un fallo en la matrix, contáctanos a través de este canal seguro.
              </p>

              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined text-green-500 text-3xl">
                    support_agent
                  </span>
                  <span className="text-white tracking-wide">Soporte Técnico Niklan Arts</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined text-green-500 text-3xl">
                    location_on
                  </span>
                  <span className="text-white tracking-wide">Salvatierra, Guanajuato, México</span>
                </div>
                <div className="flex items-center gap-4 text-sm text-zinc-400">
                  <span className="material-symbols-outlined text-green-500 text-2xl">gavel</span>
                  <div className="flex gap-3">
                    <Link to="/privacy" className="hover:text-white underline">
                      Privacidad
                    </Link>
                    <span>•</span>
                    <Link to="/terms" className="hover:text-white underline">
                      Términos
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Formulario */}
            <div className="bg-[#161b22] border border-zinc-800 p-6 md:p-8 rounded-xl shadow-lg">
              <form
                action="https://formspree.io/f/maqqpywy"
                method="POST"
                className="flex flex-col gap-6"
              >
                <div>
                  <label className="block text-green-500 font-mono text-xs tracking-widest mb-2 uppercase">
                    Tu Correo
                  </label>
                  <input
                    type="email"
                    name="email"
                    className="w-full bg-[#0d1117] border border-zinc-700 text-white px-4 py-3 rounded focus:outline-none focus:border-green-500 transition-colors"
                    placeholder="usuario@ejemplo.com"
                    required
                  />
                </div>

                <div>
                  <label className="block text-green-500 font-mono text-xs tracking-widest mb-2 uppercase">
                    Mensaje de Datos
                  </label>
                  <textarea
                    name="message"
                    rows="4"
                    className="w-full bg-[#0d1117] border border-zinc-700 text-white px-4 py-3 rounded focus:outline-none focus:border-green-500 transition-colors resize-none"
                    placeholder="Escribe aquí..."
                    required
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="bg-[#21262d] border border-zinc-700 hover:bg-zinc-700 hover:text-white text-zinc-300 px-6 py-3 rounded font-bold tracking-widest transition-all flex items-center justify-center gap-2 mt-2"
                >
                  <span className="material-symbols-outlined text-sm">send</span>
                  ENVIAR MENSAJE
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>

      {/* --- EL VISOR MODAL --- */}
      {selectedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Inspección de activo visual"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md p-4"
          onClick={closeModal}
        >
          <div
            className="relative inline-block border-[3px] border-green-500 rounded-xl shadow-[0_0_40px_rgba(34,197,94,0.6)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeModal}
              aria-label="Cerrar visor"
              className="absolute top-4 right-4 bg-black/60 text-white rounded-full p-2 hover:bg-green-500 hover:text-black transition-colors z-10 flex items-center justify-center backdrop-blur-sm"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <img
              src={selectedImage}
              alt="Visor"
              className="max-h-[85vh] max-w-full block rounded-lg object-contain"
            />
            <div className="absolute bottom-0 left-0 right-0 bg-black/90 text-green-500 font-mono text-center p-3 border-t border-green-500 text-sm font-bold tracking-widest">
              INSPECCIÓN DE ACTIVO VISUAL_
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Arts;
