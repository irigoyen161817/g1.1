import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import PaginaCuestionario from './components/PaginaCuestionario'
import PaginaInicioSesion from './components/PaginaInicioSesion'
import PaginaLogros from './components/PaginaLogros'
import PaginaNuevaPregunta from './components/PaginaNuevaPregunta'
import PaginaRegistro from './components/PaginaRegistro'
import PaginaRevisarPropuestas from './components/PaginaRevisarPropuestas'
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
              <Route
                path="/proponer"
                element={
                  <PaginaNuevaPregunta
                    rutaEnvio="/api/propuestas"
                    rutaVolver="/"
                    textoVolver="Volver a las temáticas"
                    titulo="Proponer una pregunta"
                    descripcion="Un profesor la revisará antes de que aparezca en los cuestionarios."
                    textoBoton="Enviar propuesta"
                    textoEnviando="Enviando propuesta..."
                    textoSinTematicas="No hay temáticas disponibles."
                    obtenerMensajeExito={() =>
                      'Gracias. Tu pregunta queda pendiente de revisión por un profesor.'
                    }
                  />
                }
              />
            </Route>

            <Route element={<RutaProtegida rol="docente" />}>
              <Route path="/docente" element={<PanelDocente />} />
              <Route path="/docente/preguntas/nueva" element={<PaginaNuevaPregunta />} />
              <Route path="/docente/propuestas" element={<PaginaRevisarPropuestas />} />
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
