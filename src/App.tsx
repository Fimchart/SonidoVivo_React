// src/App.tsx
import { Routes, Route } from 'react-router-dom';
import Navbar from './assets/components/organism/Navbar';
import Footer from './assets/components/organism/Footer';
import Inicio from './pages/Inicio';
import Productos from './pages/Productos';
import ProductoDetalle from './pages/ProductoDetalle';
import QuienesSomos from './pages/QuienesSomos';
import Contacto from './pages/Contacto';
import PreguntasFrecuentes from './pages/PreguntasFrecuentes';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Carrito from './pages/Carrito';
import MisCompras from './pages/MisCompras';
import Admin from './pages/Admin';
import RutaProtegida from './context/RutaProtegida';

function App() {
  return (
    <div className="d-flex flex-column min-vh-100" style={{ backgroundColor: '#181b20' }}>
      <Navbar />

      <div className="flex-grow-1">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/producto/:id" element={<ProductoDetalle />} />
          <Route path="/quienessomos" element={<QuienesSomos />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="/preguntas-frecuentes" element={<PreguntasFrecuentes />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/carrito" element={<Carrito />} />

          <Route
            path="/mis-compras"
            element={
              <RutaProtegida>
                <MisCompras />
              </RutaProtegida>
            }
          />

          <Route
            path="/admin"
            element={
              <RutaProtegida rolRequerido="admin">
                <Admin />
              </RutaProtegida>
            }
          />
        </Routes>
      </div>

      <Footer />
    </div>
  );
}

export default App;