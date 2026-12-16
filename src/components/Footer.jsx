import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="w-full bg-surface-container-lowest border-t border-white/10 z-10 relative">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-white/10">
          {/* Identidad */}
          <div className="flex flex-col gap-2">
            <Link to="/" className="flex items-center gap-3 w-fit group">
              <img
                src="/niklanlogo.png"
                alt="Logo Niklan"
                className="h-8 w-auto object-contain"
              />
              <span className="text-lg font-black text-white tracking-widest uppercase group-hover:text-primary-fixed transition-colors">
                NIKLAN
              </span>
            </Link>
            <p className="font-inter text-xs text-zinc-400 leading-relaxed max-w-xs mt-2">
              Ingeniería en desarrollo de software, automatización con IA y mantenimiento técnico de hardware.
            </p>
            <div className="flex items-center gap-1.5 font-inter text-xs text-zinc-500 mt-1">
              <span className="material-symbols-outlined text-primary-fixed text-sm">location_on</span>
              Salvatierra, Guanajuato, México.
            </div>
          </div>

          {/* Navegación */}
          <div>
            <h3 className="text-xs font-label-caps uppercase tracking-widest text-primary-fixed mb-4">
              Ecosistema
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link to="/juegos" className="hover:text-white transition-colors">
                  Juegos & Meowl Labs
                </Link>
              </li>
              <li>
                <Link to="/perfil" className="hover:text-white transition-colors">
                  Mi Perfil
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-white transition-colors">
                  Guía de Comandos (/help)
                </Link>
              </li>
              <li>
                <Link to="/sandbox" className="hover:text-white transition-colors">
                  Proyectos ITESS
                </Link>
              </li>
              <li>
                <Link to="/manuales" className="hover:text-white transition-colors">
                  Manuales Técnicos
                </Link>
              </li>
              <li>
                <Link to="/arts" className="hover:text-white transition-colors">
                  Niklan Arts Gallery
                </Link>
              </li>
              <li>
                <a href="/#contacto" className="hover:text-white transition-colors">
                  Contacto
                </a>
              </li>
            </ul>
          </div>

          {/* Legal y Soporte */}
          <div>
            <h3 className="text-xs font-label-caps uppercase tracking-widest text-primary-fixed mb-4">
              Legal & Soporte
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  Política de Privacidad
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Términos de Servicio
                </Link>
              </li>
              <li>
                <a
                  href="https://www.deviantart.com/anletara"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors inline-flex items-center gap-1.5"
                >
                  DeviantArt
                  <span className="material-symbols-outlined text-xs">open_in_new</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-zinc-500 font-inter">
          <span>© 2026 Niklan. Todos los derechos reservados.</span>
          <span className="font-mono text-[11px] text-zinc-600">
            niklan.org // Software & Hardware Engineering
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
