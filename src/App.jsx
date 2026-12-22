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
          {/* Portal Meowl con App Shell responsivo aislado */}
          <Route element={<MeowlAppShell />}>
            <Route path="/juegos/meowl" element={<MeowlHub />} />
            <Route path="/catalogos" element={<Catalogos />} />
            <Route path="/help" element={<Help />} />
            <Route path="/perfil" element={<Perfil />} />
          </Route>

          {/* Resto del ecosistema Niklan (conserva Navbar + Footer intactos) */}
          <Route element={<PublicSiteLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/sandbox" element={<Sandbox />} />
            <Route path="/sandbox/:projectId" element={<ProjectDetail />} />

            {/* Rutas de Manuales Técnicos */}
            <Route path="/manuales" element={<Manuales />} />
            <Route path="/manuales/:manualId" element={<ManualDetail />} />

            {/* Acceso Niklan (pantalla limpia intacta) */}
            <Route path="/login" element={<Login />} />

            {/* Catálogo de Juegos */}
            <Route path="/juegos" element={<Juegos />} />

            {/* Rutas del Ecosistema Niklan Arts */}
            <Route path="/arts" element={<Arts />} />
            <Route path="/profile" element={<Profile />} />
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
