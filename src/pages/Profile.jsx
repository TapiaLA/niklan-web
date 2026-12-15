import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const Profile = () => {
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [purchases, setPurchases] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloadStatus, setDownloadStatus] = useState({ state: 'idle', timeLeft: 0 });

  const timerIntervalRef = useRef(null);
  const errorTimeoutRef = useRef(null);

  // Limpiar temporizadores al desmontar para evitar fugas de memoria
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const fetchProfileData = async () => {
      if (!supabase) {
        navigate('/');
        return;
      }

      const {
        data: { session: activeSession },
      } = await supabase.auth.getSession();

      if (!activeSession) {
        navigate('/');
        return;
      }

      setSession(activeSession);

      const { data, error } = await supabase
        .from('purchases')
        .select('*')
        .eq('user_id', activeSession.user.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setPurchases(data);
      }

      setIsLoading(false);
    };

    fetchProfileData();
  }, [navigate]);

  // --- FUNCIÓN DE DESCARGA SEGURA (EDGE FUNCTION) ---
  const handleDownload = async () => {
    if (!supabase || downloadStatus.state === 'loading' || downloadStatus.state === 'timer') return;

    setDownloadStatus({ state: 'loading', timeLeft: 0 });

    try {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();
      if (!currentSession) {
        alert('Tu sesión expiró. Por favor inicia sesión nuevamente.');
        navigate('/');
        return;
      }

      const { data, error } = await supabase.functions.invoke('generar-link-r2', {
        body: { filename: 'deus_corruptus_premium.zip' },
      });

      if (error || !data?.signedUrl) {
        throw new Error('Acceso Denegado o Error del Servidor');
      }

      window.location.href = data.signedUrl;

      setDownloadStatus({ state: 'timer', timeLeft: 60 });

      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      let timeLeft = 60;
      timerIntervalRef.current = setInterval(() => {
        timeLeft -= 1;
        if (timeLeft <= 0) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
          setDownloadStatus({ state: 'idle', timeLeft: 0 });
        } else {
          setDownloadStatus({ state: 'timer', timeLeft });
        }
      }, 1000);
    } catch (err) {
      console.error('Error de Descarga:', err);
      setDownloadStatus({ state: 'error', timeLeft: 0 });

      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = setTimeout(() => {
        setDownloadStatus({ state: 'idle', timeLeft: 0 });
      }, 3000);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-transparent border-t-green-500 rounded-full animate-spin mb-4"></div>
          <p className="text-green-500 font-mono tracking-widest animate-pulse">
            CARGANDO DATOS CLASIFICADOS...
          </p>
        </div>
      </div>
    );
  }

  const userName = session?.user?.user_metadata?.full_name || 'Ingeniero';

  return (
    <div className="min-h-screen bg-[#0d1117] pt-[120px] pb-20 relative overflow-hidden flex flex-col items-center font-sans text-on-surface">
      <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none"></div>

      <div className="w-full max-w-5xl px-4 md:px-6 relative z-10">
        {/* --- HEADER DEL PERFIL --- */}
        <div className="text-center border-b border-zinc-800 pb-10 mb-10">
          <h1 className="font-h1 text-3xl md:text-5xl text-green-500 mb-2 tracking-widest uppercase drop-shadow-[0_0_15px_rgba(34,197,94,0.3)]">
            BIENVENIDO, {userName}
          </h1>
          <p className="text-zinc-500 font-mono text-xs md:text-sm tracking-widest break-all">
            PROTOCOLO DE ACCESO ACTIVO PARA:{' '}
            <span className="text-white">{session?.user?.email}</span>
          </p>
        </div>

        {/* --- REJILLA DE COMPRAS --- */}
        {purchases.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {purchases.map((item) => {
              if (item.product_id === 'deus_corruptus_premium') {
                return (
                  <div
                    key={item.id}
                    className="bg-[#161b22] border border-green-500/30 rounded-xl p-6 hover:shadow-[0_0_20px_rgba(34,197,94,0.15)] hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <span className="bg-green-500/10 text-green-500 text-xs font-bold px-2 py-1 rounded border border-green-500/30">
                        ACCESO ACTIVO
                      </span>
                      <span className="material-symbols-outlined text-green-500">lock_open</span>
                    </div>

                    <h3 className="text-xl text-white font-bold mb-1">Deus Corruptus Premium</h3>
                    <p className="text-zinc-500 text-sm mb-6 font-mono">
                      Pack de Ingeniería Visual (327 MB)
                    </p>

                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={downloadStatus.state !== 'idle'}
                      className={`w-full flex items-center justify-center gap-2 py-3 rounded font-bold tracking-widest uppercase transition-all duration-300 ${
                        downloadStatus.state === 'loading'
                          ? 'bg-zinc-800 text-green-500 border border-green-500/50 opacity-80 cursor-wait'
                          : downloadStatus.state === 'timer'
                            ? 'bg-transparent border border-yellow-500 text-yellow-500 animate-pulse cursor-not-allowed'
                            : downloadStatus.state === 'error'
                              ? 'bg-red-500/10 border border-red-500 text-red-500'
                              : 'bg-green-500/10 border border-green-500 text-green-400 hover:bg-green-500 hover:text-black shadow-[0_0_10px_rgba(34,197,94,0.1)]'
                      }`}
                    >
                      {downloadStatus.state === 'loading' && (
                        <>
                          <div className="w-4 h-4 border-2 border-transparent border-t-green-500 rounded-full animate-spin"></div>
                          <span>Autenticando...</span>
                        </>
                      )}

                      {downloadStatus.state === 'timer' && (
                        <>
                          <span className="material-symbols-outlined">hourglass_top</span>
                          <span>Link Activo: {downloadStatus.timeLeft}s</span>
                        </>
                      )}

                      {downloadStatus.state === 'error' && (
                        <>
                          <span className="material-symbols-outlined">error</span>
                          <span>Error Servidor</span>
                        </>
                      )}

                      {downloadStatus.state === 'idle' && (
                        <>
                          <span className="material-symbols-outlined">cloud_download</span>
                          <span>Descargar Link</span>
                        </>
                      )}
                    </button>

                    <div className="text-center mt-3">
                      <p className="text-zinc-600 text-xs font-mono flex items-center justify-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">timer</span>
                        Enlace temporal de 60 segundos
                      </p>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="bg-[#161b22] border border-zinc-800 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <span className="bg-zinc-800 text-zinc-300 text-xs font-mono px-2 py-1 rounded">
                      ACTIVO REGISTRADO
                    </span>
                    <h3 className="text-lg text-white font-bold mt-4">{item.product_id}</h3>
                  </div>
                  <p className="text-zinc-500 text-xs font-mono mt-6">
                    Contacta soporte si necesitas re-habilitar este enlace.
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 bg-[#161b22] border border-zinc-800 rounded-xl mt-8 px-4">
            <span className="material-symbols-outlined text-zinc-700 text-[80px] mb-4">
              folder_off
            </span>
            <p className="text-zinc-400 text-lg mb-8">No se detectaron protocolos de compra activos.</p>
            <Link
              to="/arts"
              className="inline-flex items-center gap-2 bg-transparent border border-green-500 text-green-500 hover:bg-green-500 hover:text-black px-6 py-3 rounded font-bold tracking-widest uppercase transition-all duration-300"
            >
              Explorar Galería
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
