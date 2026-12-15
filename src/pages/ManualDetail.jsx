import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { manuales } from '../manualesData';

const ManualDetail = () => {
  const { manualId } = useParams();
  const manual = manuales.find((m) => m.id === manualId);

  // Estados para modal de imagen y visor inline de PDF
  const [selectedImage, setSelectedImage] = useState(null);
  const [showInlinePdf, setShowInlinePdf] = useState(false);

  // Cierre del lightbox con tecla Escape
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

  if (!manual) {
    return (
      <div className="min-h-screen bg-surface-dim pt-36 px-6 text-center">
        <div className="max-w-md mx-auto bg-surface-container-low border border-white/10 rounded-2xl p-8">
          <span className="material-symbols-outlined text-5xl text-error mb-4">error_outline</span>
          <h2 className="text-2xl font-bold text-white mb-2">Manual no encontrado</h2>
          <p className="text-on-surface-variant text-sm mb-6">
            El documento solicitado no existe en la biblioteca de manuales.
          </p>
          <Link
            to="/manuales"
            className="inline-flex items-center gap-2 bg-primary-fixed text-black font-label-caps uppercase text-xs font-bold px-6 py-3 rounded hover:bg-white transition-colors"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Volver a la lista de manuales
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-dim pt-28 md:pt-32 pb-24 px-4 md:px-8 bg-grid">
      <div className="max-w-[1280px] mx-auto">
        {/* Navegación y Breadcrumb */}
        <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
          <Link
            to="/manuales"
            className="text-primary-fixed hover:text-white inline-flex items-center gap-2 text-sm font-label-caps uppercase tracking-wider transition-colors"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span> Regresar a Manuales
          </Link>

          <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            MANUAL VERIFICADO // NIKLAN LAB
          </div>
        </div>

        {/* Encabezado Principal */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-12">
          {/* Columna Izquierda: Información Principal y Botones de Acción */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-primary-fixed/15 text-primary-fixed border border-primary-fixed/30 text-xs font-label-caps uppercase px-3 py-1 rounded-full font-bold tracking-wider">
                {manual.category}
              </span>
              {manual.badge && (
                <span className="bg-white/10 text-white text-xs font-label-caps uppercase px-3 py-1 rounded-full">
                  {manual.badge}
                </span>
              )}
              {manual.version && (
                <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 text-xs font-mono px-3 py-1 rounded-full">
                  {manual.version}
                </span>
              )}
            </div>

            <h1 className="font-h1 text-3xl md:text-5xl font-black text-white tracking-tight leading-tight">
              {manual.title}
            </h1>

            {manual.subtitle && (
              <p className="text-cyan-400 font-medium text-base md:text-lg">{manual.subtitle}</p>
            )}

            <p className="text-on-surface-variant text-base leading-relaxed mt-1">{manual.desc}</p>

            {/* BOTONES PRINCIPALES DE ACCIÓN: VER MANUAL & DESCARGAR */}
            <div className="p-4 sm:p-5 rounded-xl bg-surface-container-low border border-white/10 mt-4 flex flex-col sm:flex-row gap-3">
              <a
                href={manual.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2.5 bg-primary-fixed text-black font-label-caps uppercase text-xs font-bold px-6 py-3.5 rounded-lg hover:bg-white hover:shadow-[0_0_20px_rgba(0,240,255,0.4)] transition-all transform hover:-translate-y-0.5"
                title="Abrir el documento PDF directamente en una pestaña del navegador"
              >
                <span className="material-symbols-outlined text-lg">visibility</span>
                Ver Manual en Navegador
              </a>

              <a
                href={manual.pdfUrl}
                download={manual.pdfFilename || 'Manual.pdf'}
                className="flex-1 inline-flex items-center justify-center gap-2.5 bg-zinc-900 border border-primary-fixed/40 text-primary-fixed font-label-caps uppercase text-xs font-bold px-6 py-3.5 rounded-lg hover:bg-primary-fixed/10 hover:border-primary-fixed transition-all transform hover:-translate-y-0.5"
                title="Descargar archivo PDF al dispositivo"
              >
                <span className="material-symbols-outlined text-lg">file_download</span>
                Descargar ({manual.pdfSize || 'PDF'})
              </a>

              <button
                type="button"
                onClick={() => setShowInlinePdf((prev) => !prev)}
                className={`px-4 py-3.5 rounded-lg text-xs font-label-caps uppercase border transition-all flex items-center justify-center gap-1.5 ${
                  showInlinePdf
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10'
                }`}
                title="Mostrar/Ocultar visor interactivo en esta misma página"
              >
                <span className="material-symbols-outlined text-base">
                  {showInlinePdf ? 'close_fullscreen' : 'preview'}
                </span>
                <span>{showInlinePdf ? 'Ocultar Visor' : 'Visor Rápido'}</span>
              </button>
            </div>

            {/* Metadatos Rápidos */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-surface-container-low border border-white/5 p-3 rounded-lg">
                <span className="text-[10px] text-zinc-500 uppercase font-label-caps block">
                  Autor
                </span>
                <span className="text-white font-semibold text-xs truncate block mt-1">
                  {manual.author}
                </span>
              </div>
              <div className="bg-surface-container-low border border-white/5 p-3 rounded-lg">
                <span className="text-[10px] text-zinc-500 uppercase font-label-caps block">
                  Tiempo Estimado
                </span>
                <span className="text-white font-semibold text-xs flex items-center gap-1 mt-1">
                  <span className="material-symbols-outlined text-primary-fixed text-sm">
                    schedule
                  </span>
                  {manual.estimatedTime}
                </span>
              </div>
              <div className="bg-surface-container-low border border-white/5 p-3 rounded-lg">
                <span className="text-[10px] text-zinc-500 uppercase font-label-caps block">
                  Dificultad
                </span>
                <span className="text-white font-semibold text-xs flex items-center gap-1 mt-1">
                  <span className="material-symbols-outlined text-primary-fixed text-sm">
                    signal_cellular_alt
                  </span>
                  {manual.difficulty}
                </span>
              </div>
              <div className="bg-surface-container-low border border-white/5 p-3 rounded-lg">
                <span className="text-[10px] text-zinc-500 uppercase font-label-caps block">
                  Publicación
                </span>
                <span className="text-white font-semibold text-xs flex items-center gap-1 mt-1">
                  <span className="material-symbols-outlined text-primary-fixed text-sm">
                    calendar_today
                  </span>
                  {manual.date}
                </span>
              </div>
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {manual.tags.map((tag, i) => (
                <span
                  key={i}
                  className="bg-white/5 text-zinc-300 text-xs px-2.5 py-1 rounded border border-white/5"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Columna Derecha: Portada / Banner con acceso al PDF */}
          <div className="lg:col-span-5">
            <div className="bg-surface-container-low border border-white/10 rounded-2xl overflow-hidden shadow-2xl relative group hover:glow-cyan transition-all duration-300">
              {manual.image ? (
                <img
                  src={manual.image}
                  alt={manual.title}
                  className="w-full aspect-video object-cover"
                />
              ) : (
                <div className="w-full aspect-video flex items-center justify-center bg-zinc-950 text-zinc-700">
                  <span className="material-symbols-outlined text-6xl">terminal</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none"></div>

              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary-fixed text-sm">
                    picture_as_pdf
                  </span>
                  <span className="font-mono text-[11px] text-zinc-300">Documento Oficial PDF</span>
                </div>
                <span className="bg-primary-fixed/20 border border-primary-fixed/40 text-primary-fixed text-[10px] px-2 py-0.5 rounded font-mono">
                  {manual.pdfSize || 'PDF'}
                </span>
              </div>
            </div>

            {/* Tarjeta de Acceso Rápido al PDF (dinámica por manual) */}
            <div className="mt-4 p-4 rounded-xl bg-surface-container-low border border-white/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                  <span className="material-symbols-outlined">picture_as_pdf</span>
                </div>
                <div className="min-w-0">
                  <div className="text-white text-xs font-bold truncate">
                    {manual.pdfFilename || `${manual.title}.pdf`}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {manual.pdfSize || 'PDF'} • Documento completo con diagramas
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={manual.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded bg-white/5 hover:bg-primary-fixed hover:text-black text-primary-fixed transition-colors"
                  title="Abrir en navegador"
                  aria-label="Abrir PDF en una pestaña nueva"
                >
                  <span className="material-symbols-outlined text-base">open_in_new</span>
                </a>
                <a
                  href={manual.pdfUrl}
                  download={manual.pdfFilename || 'Manual.pdf'}
                  className="p-2 rounded bg-white/5 hover:bg-primary-fixed hover:text-black text-primary-fixed transition-colors"
                  title="Descargar"
                  aria-label="Descargar PDF"
                >
                  <span className="material-symbols-outlined text-base">download</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* VISOR INLINE DE PDF (Si está activo) */}
        {showInlinePdf && (
          <div className="mb-12 bg-surface-container-low border border-primary-fixed/30 rounded-xl overflow-hidden shadow-2xl fade-in">
            <div className="bg-zinc-950 px-4 md:px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
                <span className="material-symbols-outlined text-base">chrome_reader_mode</span>
                <span className="truncate">Visor Interactivo // {manual.title}</span>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={manual.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-zinc-400 hover:text-white flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-xs">open_in_new</span> Pestaña nueva
                </a>
                <button
                  type="button"
                  onClick={() => setShowInlinePdf(false)}
                  className="text-zinc-400 hover:text-white text-xs flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-xs">close</span> Cerrar
                </button>
              </div>
            </div>
            <div className="md:hidden px-4 py-2.5 bg-zinc-900/90 border-b border-white/10 flex items-center justify-between gap-3 text-xs text-zinc-400">
              <span>Algunos navegadores móviles limitan PDFs embebidos.</span>
              <a
                href={manual.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-fixed font-semibold whitespace-nowrap underline"
              >
                Abrir directo
              </a>
            </div>
            <div className="h-[65vh] md:h-[750px] w-full bg-zinc-900">
              <iframe
                src={`${manual.pdfUrl}#toolbar=1&navpanes=0`}
                className="w-full h-full border-0"
                title={`Visor de ${manual.title}`}
              />
            </div>
          </div>
        )}

        {/* SECCIÓN DE IMÁGENES PREVIAS */}
        {manual.previewImages && manual.previewImages.length > 0 && (
          <section className="mb-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
              <div>
                <span className="text-primary-fixed text-xs font-label-caps uppercase tracking-widest block mb-1">
                  Evidencia y Pasos Visuales
                </span>
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary-fixed">photo_library</span>
                  Capturas del Proceso de Instalación
                </h2>
              </div>
              <p className="text-xs text-zinc-400">
                Haz clic en cualquier imagen para verla en tamaño completo y con detalle técnico.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {manual.previewImages.map((img, index) => (
                <button
                  type="button"
                  key={index}
                  onClick={() => setSelectedImage(img)}
                  className="bg-surface-container-low border border-white/10 rounded-xl overflow-hidden group cursor-pointer hover:border-primary-fixed/60 hover:glow-cyan transition-all duration-300 flex flex-col text-left"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-black/40">
                    <img
                      src={img.url}
                      alt={img.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white">
                      <span className="material-symbols-outlined text-2xl text-primary-fixed">
                        zoom_in
                      </span>
                      <span className="text-xs font-label-caps uppercase font-bold tracking-wider">
                        Ampliar
                      </span>
                    </div>
                    <div className="absolute top-2 left-2 bg-black/80 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-mono text-cyan-300 border border-white/10">
                      FIGURA {index + 1}
                    </div>
                  </div>

                  <div className="p-4 flex flex-col flex-grow w-full">
                    <h3 className="text-white font-bold text-sm group-hover:text-primary-fixed transition-colors mb-1.5">
                      {img.title}
                    </h3>
                    <p className="text-zinc-400 text-xs leading-relaxed flex-grow">{img.caption}</p>
                    <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-primary-fixed font-label-caps uppercase">
                      <span>Ver captura</span>
                      <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">
                        arrow_forward
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Resumen & Requisitos Técnicos */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          {/* Resumen Ejecutivo */}
          <div className="lg:col-span-2 bg-surface-container-low border border-white/10 rounded-xl p-6 md:p-8">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
              <span className="material-symbols-outlined text-primary-fixed">info</span>
              Resumen de la Guía
            </h2>
            <p className="text-on-surface-variant leading-relaxed text-sm md:text-base">
              {manual.summary || manual.desc}
            </p>

            {/* Prerrequisitos */}
            {manual.prerequisites && (
              <div className="mt-6 pt-6 border-t border-white/10">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-yellow-400 text-base">
                    warning
                  </span>
                  Antes de comenzar (Prerrequisitos)
                </h3>
                <ul className="space-y-2">
                  {manual.prerequisites.map((req, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-sm text-on-surface-variant"
                    >
                      <span className="material-symbols-outlined text-primary-fixed text-sm mt-0.5">
                        check_circle
                      </span>
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Requisitos de Sistema / Especificaciones */}
          <div className="bg-surface-container-low border border-white/10 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
                <span className="material-symbols-outlined text-primary-fixed">
                  desktop_windows
                </span>
                Requisitos del Sistema
              </h2>
              {manual.requirements ? (
                <div className="space-y-3">
                  <div className="border-b border-white/5 pb-2">
                    <span className="text-[11px] uppercase font-label-caps text-zinc-500 block">
                      Sistema Operativo
                    </span>
                    <span className="text-sm text-zinc-200">{manual.requirements.os}</span>
                  </div>
                  <div className="border-b border-white/5 pb-2">
                    <span className="text-[11px] uppercase font-label-caps text-zinc-500 block">
                      Memoria RAM
                    </span>
                    <span className="text-sm text-zinc-200">{manual.requirements.ram}</span>
                  </div>
                  <div className="border-b border-white/5 pb-2">
                    <span className="text-[11px] uppercase font-label-caps text-zinc-500 block">
                      Almacenamiento
                    </span>
                    <span className="text-sm text-zinc-200">{manual.requirements.storage}</span>
                  </div>
                  <div>
                    <span className="text-[11px] uppercase font-label-caps text-zinc-500 block">
                      Procesador
                    </span>
                    <span className="text-sm text-zinc-200">{manual.requirements.cpu}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-zinc-500">
                  No se han especificado requisitos estrictos.
                </p>
              )}
            </div>

            {/* Descargas o Recursos del Manual */}
            {manual.downloads && manual.downloads.length > 0 && (
              <div className="mt-6 pt-4 border-t border-white/10">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-xs text-primary-fixed">
                    download
                  </span>
                  Archivos & Descargas
                </h3>
                <div className="space-y-2">
                  {manual.downloads.map((down, idx) => {
                    const isAvailable = Boolean(down.url && down.url !== '#');
                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded flex items-center justify-between gap-2 text-xs ${
                          down.isMainManual
                            ? 'bg-primary-fixed/10 border border-primary-fixed/30'
                            : 'bg-zinc-900/80 border border-white/5'
                        }`}
                      >
                        <div className="overflow-hidden pr-2">
                          <div
                            className={`font-medium truncate ${
                              down.isMainManual ? 'text-primary-fixed font-bold' : 'text-white'
                            }`}
                          >
                            {down.name}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            {down.size} • {down.type}
                          </div>
                        </div>
                        {isAvailable ? (
                          <a
                            href={down.url}
                            download={
                              down.isMainManual ? manual.pdfFilename || 'Manual.pdf' : undefined
                            }
                            className="text-primary-fixed hover:text-white p-1.5 rounded bg-white/5 hover:bg-primary-fixed/20 transition-colors shrink-0"
                            title={
                              down.isMainManual ? 'Descargar manual PDF' : 'Descargar archivo'
                            }
                            aria-label={`Descargar ${down.name}`}
                          >
                            <span className="material-symbols-outlined text-sm">file_download</span>
                          </a>
                        ) : (
                          <span className="text-[10px] font-mono uppercase text-zinc-500 bg-white/5 px-2 py-1 rounded border border-white/5 shrink-0">
                            Externo
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sección de Procedimiento Paso a Paso Completo */}
        <div className="bg-surface-container-low border border-white/10 rounded-xl p-6 md:p-10 mb-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-4 border-b border-white/10">
            <div>
              <span className="text-primary-fixed text-xs font-label-caps uppercase tracking-widest block mb-1">
                Fases del Manual Oficial
              </span>
              <h2 className="text-2xl font-bold text-white">Procedimiento Paso a Paso</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-zinc-400 bg-white/5 px-3 py-1.5 rounded border border-white/5">
                {manual.steps ? manual.steps.length : 0} Pasos Documentados
              </span>
              <a
                href={manual.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-label-caps text-primary-fixed hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-xs">picture_as_pdf</span> Ver en PDF
              </a>
            </div>
          </div>

          {manual.steps && manual.steps.length > 0 ? (
            <div className="space-y-8">
              {manual.steps.map((step) => (
                <div
                  key={step.number}
                  className="relative pl-6 md:pl-10 border-l-2 border-primary-fixed/30 hover:border-primary-fixed transition-colors pb-6 last:pb-0"
                >
                  <div className="absolute -left-[17px] top-0 w-8 h-8 rounded-full bg-surface-dim border-2 border-primary-fixed text-primary-fixed font-bold flex items-center justify-center text-sm shadow-[0_0_10px_rgba(125,244,255,0.3)]">
                    {step.number}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    {step.phase && (
                      <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-2 py-0.5 rounded">
                        {step.phase}
                      </span>
                    )}
                    <h3 className="text-lg md:text-xl font-bold text-white">{step.title}</h3>
                  </div>

                  <p className="text-on-surface-variant text-sm md:text-base leading-relaxed mb-3">
                    {step.description}
                  </p>

                  {step.tips && (
                    <div className="bg-zinc-950/70 border border-primary-fixed/20 p-3.5 rounded-lg flex items-start gap-2.5 text-xs text-zinc-300">
                      <span className="material-symbols-outlined text-primary-fixed text-base shrink-0 mt-0.5">
                        lightbulb
                      </span>
                      <div>
                        <span className="font-bold text-primary-fixed mr-1">Nota técnica:</span>
                        {step.tips}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-500 text-sm italic">Cargando pasos del manual...</p>
          )}

          {/* Banner Inferior de Descarga y Soporte */}
          <div className="mt-10 p-5 rounded-xl bg-gradient-to-r from-primary-fixed/10 via-surface-container to-surface-container border border-primary-fixed/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary-fixed text-3xl">
                verified
              </span>
              <div className="text-xs text-zinc-300">
                <span className="font-bold text-white block text-sm">
                  ¿Prefieres leer o imprimir el manual completo?
                </span>
                Descarga el archivo PDF oficial con todas las figuras, advertencias y pasos detallados.
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto justify-center">
              <a
                href={manual.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-primary-fixed text-black text-xs font-label-caps uppercase font-bold px-5 py-2.5 rounded hover:bg-white transition-all flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">visibility</span> Ver Manual
              </a>
              <a
                href={manual.pdfUrl}
                download={manual.pdfFilename || 'Manual.pdf'}
                className="bg-zinc-900 border border-white/20 text-white text-xs font-label-caps uppercase font-bold px-5 py-2.5 rounded hover:border-primary-fixed hover:text-primary-fixed transition-all flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">download</span> Descargar
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL / LIGHTBOX PARA AMPLIAR IMÁGENES PREVIAS */}
      {selectedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedImage.title}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-zinc-950 border border-white/20 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 md:px-6 py-4 border-b border-white/10 bg-zinc-900/80">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-primary-fixed shrink-0">image</span>
                <span className="text-white font-bold text-sm truncate">{selectedImage.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/20 text-zinc-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
                title="Cerrar (Esc)"
                aria-label="Cerrar visor de imagen"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            <div className="p-4 bg-black flex items-center justify-center max-h-[70vh] overflow-auto">
              <img
                src={selectedImage.url}
                alt={selectedImage.title}
                className="max-h-[65vh] w-auto object-contain rounded"
              />
            </div>

            <div className="p-4 bg-zinc-950 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-zinc-400">
              <p className="max-w-xl">{selectedImage.caption}</p>
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-1.5 rounded font-label-caps uppercase text-[11px] transition-colors shrink-0 self-end sm:self-auto"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManualDetail;
