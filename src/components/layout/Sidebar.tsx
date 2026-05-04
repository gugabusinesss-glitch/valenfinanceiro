import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, TrendingUp, TrendingDown, RefreshCw,
  DollarSign, CreditCard, Wallet, BarChart2, HelpCircle, LogOut, ArrowDownUp,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { cn } from '../../lib/utils'

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Painel Principal' },
  { to: '/fluxo', icon: ArrowDownUp, label: 'Fluxo do Dinheiro' },
  { to: '/aportes', icon: TrendingUp, label: 'Aportes' },
  { to: '/despesas', icon: TrendingDown, label: 'Despesas' },
  { to: '/recorrentes', icon: RefreshCw, label: 'Custos Fixos' },
  { to: '/receitas', icon: DollarSign, label: 'Receitas' },
  { to: '/dividas', icon: CreditCard, label: 'Dívidas' },
  { to: '/saques', icon: Wallet, label: 'Saques' },
  { to: '/relatorio', icon: BarChart2, label: 'Relatório' },
  { to: '/ajuda', icon: HelpCircle, label: 'Ajuda' },
]

interface SidebarProps {
  onClose?: () => void
}

export function Sidebar({ onClose }: SidebarProps) {
  const { user, signOut } = useAuth()

  return (
    <div className="flex flex-col h-full bg-surface border-r border-border-main">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-border-main">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center">
            <span className="text-white font-bold text-sm">V</span>
          </div>
          <div>
            <p className="font-semibold text-text-main text-sm">Valen Financeiro</p>
            <p className="text-xs text-text-muted">Gestão financeira</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px]',
                isActive
                  ? 'bg-brand text-white'
                  : 'text-text-muted hover:text-text-main hover:bg-border-main/50'
              )
            }
          >
            <Icon className="h-4 w-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t border-border-main">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-brand/30 flex items-center justify-center flex-shrink-0">
            <span className="text-brand-hover font-semibold text-xs">
              {user?.email?.charAt(0).toUpperCase() ?? 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-text-main truncate">{user?.email ?? 'Usuário'}</p>
          </div>
        </div>
        <button
          onClick={signOut}
          className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-text-muted hover:text-danger hover:bg-danger/10 transition-colors min-h-[44px]"
        >
          <LogOut className="h-4 w-4 flex-shrink-0" />
          Sair
        </button>
      </div>
    </div>
  )
}
