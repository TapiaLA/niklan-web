import { useState } from 'react';
import { Link } from 'react-router-dom';
import { manuales } from '../manualesData';
import { usePageMeta } from '../hooks/usePageMeta';

const Manuales = () => {
  usePageMeta({
    title: 'Manuales Técnicos y Guías PDF — Niklan (niklan.org)',
    description:
      'Repositorio de manuales técnicos, guías de instalación, automatización industrial y procedimientos Linux de Niklan.',
    canonicalPath: '/manuales',
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  const categories = ['Todos', 'Automatización Industrial', 'Software', 'Hardware'];

  const filteredManuales = manuales.filter((manual) => {
    const query = searchTerm.toLowerCase();
    const matchesSearch =
      manual.title.toLowerCase().includes(query) ||
      manual.desc.toLowerCase().includes(query) ||
      manual.tags.some((tag) => tag.toLowerCase().includes(query));

    const matchesCategory = selectedCategory === 'Todos' || manual.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="h-auto min-w-0 py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Header de la Sección */}
        <header className="mb-12">
          <Link
            to="/"
            className="text-primary-fixed hover:text-white flex items-center gap-2 mb-6 transition-colors w-fit text-sm font-label-caps uppercase"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span> Volver al inicio
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2 text-primary-fixed text-xs font-label-caps uppercase tracking-widest mb-2">
                <span className="w-2 h-2 rounded-full bg-primary-fixed animate-pulse"></span>
                Documentación & Soporte Niklan
              </div>
              <h1 className="font-h1 text-3xl md:text-5xl font-black text-white tracking-tight">
                Manuales & Guías Técnicas
              </h1>
              <p className="text-on-surface-variant max-w-2xl mt-4 text-base md:text-lg leading-relaxed">
                Repositorio de procedimientos técnicos, guías de instalación y tutoriales especializados para software industrial, automatización y hardware.
              </p>
            </div>

            {/* Contador de Manuales */}
            <div className="flex items-center gap-4 bg-surface-container-low border border-white/10 px-5 py-3 rounded-lg self-start md:self-auto">
              <span className="material-symbols-outlined text-primary-fixed text-2xl">menu_book</span>
              <div>
                <div className="text-xl font-bold text-white leading-none">{manuales.length}</div>
                <div className="text-[10px] uppercase font-label-caps text-on-surface-variant tracking-wider">
                  Manuales disponibles
                </div>
              </div>
            </div>
          </div>

          {/* Barra de Búsqueda y Filtros */}
          <div className="mt-8 flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded text-xs font-label-caps uppercase transition-all duration-200 ${
                    selectedCategory === cat
                      ? 'bg-primary-fixed text-surface-dim font-bold shadow-[0_0_12px_rgba(125,244,255,0.4)]'
                      : 'bg-surface-container-low text-zinc-400 border border-white/10 hover:text-white hover:border-white/20'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Input de Búsqueda */}
            <div className="relative w-full md:w-72">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-lg">
                search
              </span>
              <input
                type="text"
                placeholder="Buscar manual o tecnología..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-surface-container-low border border-white/10 rounded-lg pl-10 pr-9 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-primary-fixed transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Grid de Manuales */}
        {filteredManuales.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredManuales.map((manual) => (
              <article
                key={manual.id}
                className="bg-surface-container-low border border-white/10 rounded-xl overflow-hidden hover:border-primary-fixed/50 hover:glow-cyan transition-all duration-300 group flex flex-col"
              >
                {/* Área clicable principal hacia el detalle (sin enlaces anidados) */}
                <Link to={`/manuales/${manual.id}`} className="flex flex-col flex-grow">
                  {/* Portada / Imagen */}
                  <div className="relative aspect-video w-full overflow-hidden bg-surface-container-lowest border-b border-white/5">
                    {manual.image ? (
                      <img
                        src={manual.image}
                        alt={manual.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-950 text-zinc-700">
                        <span className="material-symbols-outlined text-4xl mb-2 opacity-40">
                          menu_book
                        </span>
                        <span className="font-black text-sm tracking-widest uppercase opacity-30">
                          NIKLAN MANUALS
                        </span>
                      </div>
                    )}

                    {/* Badges Flotantes sobre la portada */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                      <span className="bg-black/80 backdrop-blur-md text-primary-fixed border border-primary-fixed/30 text-[10px] font-label-caps px-2.5 py-1 rounded uppercase tracking-wider">
                        {manual.badge || manual.category}
                      </span>
                      {manual.previewImages && manual.previewImages.length > 0 && (
                        <span className="bg-black/80 backdrop-blur-md text-cyan-300 border border-cyan-500/30 text-[10px] font-mono px-2 py-0.5 rounded flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">photo_camera</span>
                          {manual.previewImages.length} Capturas
                        </span>
                      )}
                    </div>

                    {manual.version && (
                      <div className="absolute top-3 right-3">
                        <span className="bg-surface-dim/90 backdrop-blur-md text-white border border-white/20 text-[10px] font-bold px-2 py-0.5 rounded">
                          {manual.version}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Contenido de la Tarjeta */}
                  <div className="p-6 pb-4 flex flex-col flex-grow">
                    <div className="flex items-center gap-3 text-xs text-on-surface-variant mb-2">
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs text-primary-fixed">
                          schedule
                        </span>
                        {manual.estimatedTime}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs text-primary-fixed">
                          signal_cellular_alt
                        </span>
                        {manual.difficulty}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-white group-hover:text-primary-fixed transition-colors line-clamp-2">
                      {manual.title}
                    </h3>

                    <p className="text-on-surface-variant text-sm mt-3 flex-grow line-clamp-3 leading-relaxed">
                      {manual.desc}
                    </p>

                    {/* Etiquetas */}
                    <div className="flex flex-wrap gap-1.5 mt-5">
                      {manual.tags.slice(0, 3).map((tag, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] bg-white/5 text-zinc-400 px-2 py-0.5 rounded border border-white/5"
                        >
                          #{tag}
                        </span>
                      ))}
                      {manual.tags.length > 3 && (
                        <span className="text-[10px] text-zinc-500 self-center">
                          +{manual.tags.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                {/* Barra de Acciones (hermanos del Link principal, HTML válido) */}
                <div className="px-6 pb-6 pt-4 border-t border-white/10 flex items-center justify-between gap-2">
                  <Link
                    to={`/manuales/${manual.id}`}
                    className="flex items-center gap-1.5 text-xs font-bold text-white uppercase tracking-wider group-hover:text-primary-fixed transition-colors"
                  >
                    <span>Ver guía</span>
                    <span className="material-symbols-outlined text-base group-hover:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  </Link>

                  {manual.pdfUrl && (
                    <div className="flex items-center gap-1">
                      <a
                        href={manual.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded bg-white/5 hover:bg-primary-fixed hover:text-black text-primary-fixed transition-colors"
                        title="Ver PDF en el navegador"
                        aria-label={`Ver PDF de ${manual.title}`}
                      >
                        <span className="material-symbols-outlined text-sm">visibility</span>
                      </a>
                      <a
                        href={manual.pdfUrl}
                        download={manual.pdfFilename || 'Manual.pdf'}
                        className="p-1.5 rounded bg-white/5 hover:bg-primary-fixed hover:text-black text-primary-fixed transition-colors"
                        title="Descargar PDF"
                        aria-label={`Descargar PDF de ${manual.title}`}
                      >
                        <span className="material-symbols-outlined text-sm">download</span>
                      </a>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="bg-surface-container-low border border-white/10 rounded-xl p-12 text-center max-w-xl mx-auto my-12">
            <span className="material-symbols-outlined text-4xl text-zinc-600 mb-3">
              manage_search
            </span>
            <h3 className="text-white text-lg font-bold">No se encontraron manuales</h3>
            <p className="text-zinc-500 text-sm mt-1">
              No hay guías que coincidan con &quot;{searchTerm}&quot;. Intenta buscar con otros términos.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('Todos');
              }}
              className="mt-4 px-4 py-2 bg-primary-fixed/10 text-primary-fixed text-xs font-label-caps uppercase rounded border border-primary-fixed/30 hover:bg-primary-fixed hover:text-black transition-all"
            >
              Restablecer filtros
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Manuales;
