import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import PaginaCuestionario from './components/PaginaCuestionario'
import PaginaInicioSesion from './components/PaginaInicioSesion'
import PaginaRegistro from './components/PaginaRegistro'
import PanelHistorial from './components/PanelHistorial'
import SeleccionTematica from './components/SeleccionTematica'
import ProveedorSesion from './ProveedorSesion'

function App() {
  return (
    <ProveedorSesion>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SeleccionTematica />} />
          <Route path="/cuestionario/:tematicaId" element={<PaginaCuestionario />} />
          <Route path="/historial" element={<PanelHistorial />} />
          <Route path="/login" element={<PaginaInicioSesion />} />
          <Route path="/registro" element={<PaginaRegistro />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ProveedorSesion>
  )
}

export default App
