import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider';
import ScrollToTop from './components/ScrollToTop';
import Footer from './components/Footer';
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
import Help from './pages/Help';
import Login from './pages/Login';
import Perfil from './pages/Perfil';

function App() {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col">
          {/* Navbar global que se renderiza en todas las vistas */}
          <Navbar />

          <div className="flex-grow">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/sandbox" element={<Sandbox />} />
              <Route path="/sandbox/:projectId" element={<ProjectDetail />} />

              {/* Rutas de Manuales Técnicos */}
              <Route path="/manuales" element={<Manuales />} />
              <Route path="/manuales/:manualId" element={<ManualDetail />} />

              {/* Rutas de Cuenta Niklan */}
              <Route path="/login" element={<Login />} />
              <Route path="/perfil" element={<Perfil />} />

              {/* Rutas de Juegos y Meowl Labs */}
              <Route path="/juegos" element={<Juegos />} />
              <Route path="/juegos/meowl" element={<MeowlHub />} />
              <Route path="/help" element={<Help />} />

              {/* Rutas del Ecosistema Niklan Arts */}
              <Route path="/arts" element={<Arts />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/success" element={<Success />} />
              <Route path="/working" element={<Working />} />

              {/* Ruta para capturar cualquier URL inválida (Error 404) */}
              <Route path="*" element={<Error404 />} />
            </Routes>
          </div>

          {/* Footer global unificado */}
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
