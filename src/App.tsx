import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AuthProvider } from './contexts/AuthContext'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { AppLayout } from './components/layout/AppLayout'
import { TooltipProvider } from './components/ui/tooltip'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { Aportes } from './pages/Aportes'
import { Despesas } from './pages/Despesas'
import { Recorrentes } from './pages/Recorrentes'
import { Receitas } from './pages/Receitas'
import { Dividas } from './pages/Dividas'
import { Saques } from './pages/Saques'
import { Relatorio } from './pages/Relatorio'
import { Ajuda } from './pages/Ajuda'
import { Fluxo } from './pages/Fluxo'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="fluxo" element={<Fluxo />} />
                <Route path="aportes" element={<Aportes />} />
                <Route path="despesas" element={<Despesas />} />
                <Route path="recorrentes" element={<Recorrentes />} />
                <Route path="receitas" element={<Receitas />} />
                <Route path="dividas" element={<Dividas />} />
                <Route path="saques" element={<Saques />} />
                <Route path="relatorio" element={<Relatorio />} />
                <Route path="ajuda" element={<Ajuda />} />
              </Route>
            </Routes>
          </BrowserRouter>
          <Toaster richColors position="top-right" />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
