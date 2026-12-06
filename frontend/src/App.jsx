import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import PaginaCuestionario from './components/PaginaCuestionario'
import PaginaInicioSesion from './components/PaginaInicioSesion'
import PaginaLogros from './components/PaginaLogros'
import PaginaNuevaPregunta from './components/PaginaNuevaPregunta'
import PaginaRegistro from './components/PaginaRegistro'
import PanelDocente from './components/PanelDocente'
import PanelHistorial from './components/PanelHistorial'
import RutaProtegida from './components/RutaProtegida'
import RutaSinSesion from './components/RutaSinSesion'
import SeleccionTematica from './components/SeleccionTematica'
import ProveedorProgreso from './ProveedorProgreso'
import ProveedorSesion from './ProveedorSesion'

function App() {
  return (
    <ProveedorSesion>
      <ProveedorProgreso>
        <BrowserRouter>
          <Routes>
            <Route element={<RutaProtegida rol="alumno" />}>
              <Route path="/" element={<SeleccionTematica />} />
              <Route path="/cuestionario/:tematicaId" element={<PaginaCuestionario />} />
              <Route path="/historial" element={<PanelHistorial />} />
              <Route path="/logros" element={<PaginaLogros />} />
            </Route>

            <Route element={<RutaProtegida rol="docente" />}>
              <Route path="/docente" element={<PanelDocente />} />
              <Route path="/docente/preguntas/nueva" element={<PaginaNuevaPregunta />} />
            </Route>

            <Route element={<RutaSinSesion />}>
              <Route path="/login" element={<PaginaInicioSesion />} />
              <Route path="/registro" element={<PaginaRegistro />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ProveedorProgreso>
    </ProveedorSesion>
  )
}

export default App
