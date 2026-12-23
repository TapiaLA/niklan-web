import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider';
import ScrollToTop from './components/ScrollToTop';
import Footer from './components/Footer';
import MeowlAppShell from './components/MeowlAppShell';
import Navbar from './pages/Navbar';
import Landing from './pages/Landing';
import Sandbox from './pages/Sandbox';
import ProjectDetail from './pages/ProjectDetail';
import Arts from './pages/Arts';
import Success from './pages/Success';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Profile from './pages/Profile';
import Error404 from './pages/Error404';
import Working from './pages/Working';
import Manuales from './pages/Manuales';
import ManualDetail from './pages/ManualDetail';
import Juegos from './pages/Juegos';
import MeowlHub from './pages/MeowlHub';
import Catalogos from './pages/Catalogos';
import Help from './pages/Help';
import Login from './pages/Login';
import Perfil from './pages/Perfil';

// Carga diferida (lazy) de Meowl 2D para que KAPLAY no aumente el peso inicial del Home (/)
const Meowl2D = lazy(() => import('./pages/Meowl2D'));

const GameRouteFallback = () => (
  <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center gap-3 text-center">
    <div className="w-9 h-9 rounded-full border-2 border-portal-border border-t-portal-accent animate-spin" />
    <p className="font-portal-mono text-xs text-portal-muted">Cargando motor Meowl 2D...</p>
  </div>
);

const PublicSiteLayout = () => (
  <div className="min-h-screen flex flex-col">
    {/* Navbar global para páginas públicas y /login */}
    <Navbar />

    <div className="flex-grow">
      <Outlet />
    </div>

    {/* Footer global unificado */}
    <Footer />
  </div>
);

function App() {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <Routes>
          {/* Home minimalista independiente con su propia navbar fija */}
          <Route path="/" element={<Landing />} />

          {/* Panel unificado Niklan & Meowl con App Shell responsivo */}
          <Route element={<MeowlAppShell />}>
            <Route path="/juegos/meowl" element={<MeowlHub />} />
            <Route
              path="/juegos/meowl-2d"
              element={
                <Suspense fallback={<GameRouteFallback />}>
                  <Meowl2D />
                </Suspense>
              }
            />
            <Route path="/catalogos" element={<Catalogos />} />
            <Route path="/help" element={<Help />} />
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/sandbox" element={<Sandbox />} />
            <Route path="/sandbox/:projectId" element={<ProjectDetail />} />
            <Route path="/manuales" element={<Manuales />} />
            <Route path="/manuales/:manualId" element={<ManualDetail />} />
            <Route path="/juegos" element={<Juegos />} />
            <Route path="/arts" element={<Arts />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          {/* Páginas públicas independientes (acceso, legales y confirmación) */}
          <Route element={<PublicSiteLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/success" element={<Success />} />
            <Route path="/working" element={<Working />} />

            {/* Ruta para capturar cualquier URL inválida (Error 404) */}
            <Route path="*" element={<Error404 />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
