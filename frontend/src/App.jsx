import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import PaginaCuestionario from './components/PaginaCuestionario'
import PaginaInicioSesion from './components/PaginaInicioSesion'
import PaginaRegistro from './components/PaginaRegistro'
import PanelHistorial from './components/PanelHistorial'
import SeleccionTematica from './components/SeleccionTematica'
import ProveedorSesion from './ProveedorSesion'
import { useSesion } from './contextoSesion'
import { rutaInicioDeRol } from './utils'

function RutaSinSesion({ children }) {
  const { usuario, estaAutenticado } = useSesion()

  if (estaAutenticado) {
    return <Navigate to={rutaInicioDeRol(usuario.rol)} replace />
  }

  return children
}

function App() {
  return (
    <ProveedorSesion>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SeleccionTematica />} />
          <Route path="/cuestionario/:tematicaId" element={<PaginaCuestionario />} />
          <Route path="/historial" element={<PanelHistorial />} />
          <Route
            path="/login"
            element={
              <RutaSinSesion>
                <PaginaInicioSesion />
              </RutaSinSesion>
            }
          />
          <Route
            path="/registro"
            element={
              <RutaSinSesion>
                <PaginaRegistro />
              </RutaSinSesion>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ProveedorSesion>
  )
}

export default App
