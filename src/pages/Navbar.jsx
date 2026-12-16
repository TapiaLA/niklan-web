import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authContext';

const Navbar = () => {
  const { session, signOut } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const location = useLocation();
  const isHome = location.pathname === '/';

  const handleLogout = async () => {
    await signOut();
    setIsProfileOpen(false);
    setIsMenuOpen(false);
  };

  const closeMenus = () => {
    setIsMenuOpen(false);
    setIsProfileOpen(false);
  };

  return (
    <nav className="bg-zinc-950/80 backdrop-blur-md fixed top-0 left-0 right-0 w-full z-50 border-b border-white/10">
      <div className="max-w-[1440px] mx-auto flex justify-between items-center px-4 md:px-8 py-4">
        {/* --- LOGO GLITCH NIKLAN --- */}
        <Link to="/" onClick={closeMenus} className="flex items-center gap-3 group">
          <img
            src="/niklanlogo.png"
            alt="Logo Niklan"
            className="h-10 md:h-12 w-auto object-contain group-hover:rotate-6 transition-transform duration-300"
          />
          <div className="text-lg md:text-xl font-bold tracking-widest text-white uppercase relative overflow-hidden">
            <span className="relative z-10">Niklan</span>
            <span className="absolute inset-0 text-cyan-400 group-hover:animate-glitch-1 opacity-0 group-hover:opacity-100 transition-opacity">
              Niklan
            </span>
            <span className="absolute inset-0 text-error group-hover:animate-glitch-2 opacity-0 group-hover:opacity-100 transition-opacity">
              Niklan
            </span>
          </div>
        </Link>

        {/* --- MENÚ ESCRITORIO --- */}
        <div className="hidden lg:flex gap-6 xl:gap-8 items-center font-inter text-sm tracking-tighter uppercase font-medium">
          <a
            href={isHome ? '#software' : '/#software'}
            className="text-zinc-400 hover:text-cyan-300 hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.5)] transition-all scale-95 hover:scale-105 active:scale-95"
          >
            Software
          </a>
          <a
            href={isHome ? '#hardware' : '/#hardware'}
            className="text-zinc-400 hover:text-cyan-300 hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.5)] transition-all scale-95 hover:scale-105 active:scale-95"
          >
            Hardware
          </a>

          <Link
            to="/juegos"
            className="text-zinc-400 hover:text-cyan-300 hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.5)] transition-all scale-95 hover:scale-105 active:scale-95"
          >
            Juegos
          </Link>
          <Link
            to="/sandbox"
            className="text-zinc-400 hover:text-cyan-300 hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.5)] transition-all scale-95 hover:scale-105 active:scale-95"
          >
            Proyectos ITESS
          </Link>
          <Link
            to="/manuales"
            className="text-zinc-400 hover:text-cyan-300 hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.5)] transition-all scale-95 hover:scale-105 active:scale-95"
          >
            Manuales
          </Link>
          <Link
            to="/arts"
            className="text-zinc-400 hover:text-cyan-300 hover:drop-shadow-[0_0_8px_rgba(0,240,255,0.5)] transition-all scale-95 hover:scale-105 active:scale-95"
          >
            Galería
          </Link>

          {/* --- ZONA CONTACTO & AUTENTICACIÓN --- */}
          <div className="ml-4 border-l border-white/10 pl-4 relative flex items-center gap-4">
            <a
              href={isHome ? '#contacto' : '/#contacto'}
              className="inline-flex items-center justify-center bg-secondary-container text-white px-6 py-2 rounded font-label-caps uppercase hover:bg-on-secondary-fixed hover:-translate-y-0.5 hover:scale-105 transition-all duration-300"
            >
              Contacto
            </a>

            {session ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  aria-label="Abrir menú de perfil"
                  aria-expanded={isProfileOpen}
                  className="flex items-center gap-2 focus:outline-none"
                >
                  {session.user.user_metadata?.avatar_url ? (
                    <img
                      src={session.user.user_metadata.avatar_url}
                      alt="Avatar"
                      className="w-9 h-9 rounded-full border border-cyan-400 shadow-[0_0_8px_rgba(0,240,255,0.3)]"
                    />
                  ) : (
                    <span className="material-symbols-outlined text-cyan-400 text-3xl">
                      account_circle
                    </span>
                  )}
                  <span className="material-symbols-outlined text-zinc-500 text-sm">
                    expand_more
                  </span>
                </button>
                {isProfileOpen && (
                  <div className="absolute right-0 mt-3 w-52 bg-zinc-900 border border-white/10 rounded shadow-xl py-2">
                    <Link
                      to="/perfil"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-cyan-400 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">person</span>
                      Mi Perfil
                    </Link>
                    <Link
                      to="/juegos/meowl"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-cyan-400 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">smart_toy</span>
                      Meowl Labs
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex items-center gap-3 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-cyan-400 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">memory</span>
                      Adquisiciones
                    </Link>
                    <div className="border-t border-white/5 my-2"></div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-3 px-4 py-2 text-sm text-error hover:bg-zinc-800 w-full text-left transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">logout</span>
                      Cerrar Sesión
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-2 text-cyan-400 border border-cyan-400/30 px-4 py-2 rounded font-label-caps uppercase text-xs hover:bg-cyan-400 hover:text-black transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">login</span> Entrar
              </Link>
            )}
          </div>
        </div>

        {/* Botón Móvil */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-label={isMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={isMenuOpen}
            className="text-cyan-400 p-2"
          >
            <span className="material-symbols-outlined">{isMenuOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>

      {/* Menú Móvil */}
      {isMenuOpen && (
        <div className="w-full bg-zinc-950/95 backdrop-blur-lg border-t border-white/10 lg:hidden">
          <div className="flex flex-col px-6 py-6 space-y-4">
            <a
              href={isHome ? '#software' : '/#software'}
              onClick={closeMenus}
              className="text-zinc-400 hover:text-cyan-400 font-label-caps uppercase border-b border-white/5 pb-2"
            >
              Software
            </a>
            <a
              href={isHome ? '#hardware' : '/#hardware'}
              onClick={closeMenus}
              className="text-zinc-400 hover:text-cyan-400 font-label-caps uppercase border-b border-white/5 pb-2"
            >
              Hardware
            </a>
            <Link
              to="/juegos"
              onClick={closeMenus}
              className="text-zinc-400 hover:text-cyan-400 font-label-caps uppercase border-b border-white/5 pb-2"
            >
              Juegos
            </Link>
            <Link
              to="/sandbox"
              onClick={closeMenus}
              className="text-zinc-400 hover:text-cyan-400 font-label-caps uppercase border-b border-white/5 pb-2"
            >
              Proyectos ITESS
            </Link>
            <Link
              to="/manuales"
              onClick={closeMenus}
              className="text-zinc-400 hover:text-cyan-400 font-label-caps uppercase border-b border-white/5 pb-2"
            >
              Manuales
            </Link>
            <Link
              to="/arts"
              onClick={closeMenus}
              className="text-zinc-400 hover:text-cyan-400 font-label-caps uppercase border-b border-white/5 pb-2"
            >
              Galería
            </Link>
            <a
              href={isHome ? '#contacto' : '/#contacto'}
              onClick={closeMenus}
              className="text-zinc-400 hover:text-cyan-400 font-label-caps uppercase border-b border-white/5 pb-2"
            >
              Contacto
            </a>

            {session ? (
              <div className="pt-4 flex flex-col gap-3">
                <Link
                  to="/perfil"
                  onClick={closeMenus}
                  className="flex items-center gap-3 text-cyan-400"
                >
                  <span className="material-symbols-outlined">person</span> Mi Perfil
                </Link>
                <Link
                  to="/juegos/meowl"
                  onClick={closeMenus}
                  className="flex items-center gap-3 text-cyan-400"
                >
                  <span className="material-symbols-outlined">smart_toy</span> Meowl Labs
                </Link>
                <Link
                  to="/profile"
                  onClick={closeMenus}
                  className="flex items-center gap-3 text-cyan-400"
                >
                  <span className="material-symbols-outlined">memory</span> Mis Adquisiciones
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-3 text-error text-left"
                >
                  <span className="material-symbols-outlined">logout</span> Cerrar Sesión
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={closeMenus}
                className="mt-4 w-full bg-cyan-400/10 border border-cyan-400 text-cyan-400 py-3 rounded font-label-caps uppercase flex justify-center items-center gap-2"
              >
                <span className="material-symbols-outlined">login</span> Entrar
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
