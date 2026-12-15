import { useParams, Link } from 'react-router-dom';
import { proyectos } from '../proyectosData';

const ProjectDetail = () => {
  const { projectId } = useParams();
  const proyecto = proyectos.find((p) => p.id === projectId);

  if (!proyecto) {
    return <div className="text-white pt-32 pb-20 text-center">Proyecto no encontrado</div>;
  }

  return (
    <div className="min-h-screen bg-surface-dim pt-28 md:pt-32 pb-20 px-4 md:px-8">
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12">
        {/* Lado Izquierdo: Imagen / Visual */}
        <div className="bg-surface-container-low border border-white/10 rounded-2xl aspect-video flex items-center justify-center overflow-hidden shadow-[0_0_25px_rgba(0,240,255,0.08)]">
          {proyecto.image ? (
            <img src={proyecto.image} alt={proyecto.title} className="w-full h-full object-cover" />
          ) : (
            <span className="text-zinc-700 font-black text-4xl md:text-6xl opacity-20">
              NIKLAN LAB
            </span>
          )}
        </div>

        {/* Lado Derecho: Detalles */}
        <div className="flex flex-col gap-6">
          <Link
            to="/sandbox"
            className="text-primary-fixed text-sm flex items-center gap-2 hover:underline w-fit"
          >
            <span className="material-symbols-outlined text-xs">arrow_back</span> Regresar al Sandbox
          </Link>
          <div>
            <span className="bg-primary-fixed/10 text-primary-fixed px-3 py-1 rounded-full text-xs font-bold uppercase tracking-tighter">
              {proyecto.tech}
            </span>
            <h1 className="text-3xl md:text-4xl font-black text-white mt-4">{proyecto.title}</h1>
          </div>
          <p className="text-on-surface-variant text-base md:text-lg leading-relaxed">
            {proyecto.desc}
          </p>

          <div className="bg-zinc-900/50 p-6 rounded-xl border border-white/5">
            <h3 className="text-white font-bold mb-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">description</span> Documentación
            </h3>
            <p className="text-zinc-500 text-sm italic">{proyecto.doc}</p>
          </div>

          <div className="flex flex-wrap gap-4 mt-4">
            {proyecto.demo && (
              <a
                href={proyecto.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-primary-fixed text-black px-8 py-3 rounded font-bold uppercase hover:scale-105 transition-all flex items-center gap-2"
              >
                <span className="material-symbols-outlined">rocket_launch</span> Ejecutar Proyecto
              </a>
            )}
            {proyecto.github && (
              <a
                href={proyecto.github}
                target="_blank"
                rel="noopener noreferrer"
                className="group border border-outline text-white px-8 py-3 rounded font-bold uppercase hover:bg-white hover:text-black transition-all flex items-center gap-2"
              >
                <svg
                  className="w-5 h-5 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                  />
                </svg>
                Ver en GitHub
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetail;
