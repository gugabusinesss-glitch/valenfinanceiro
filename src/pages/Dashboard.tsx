import { useState } from 'react'
import { format, subMonths, startOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  TrendingUp, TrendingDown, DollarSign, RefreshCw, BarChart3,
  Zap, AlertTriangle, CheckCircle2, Clock, Wallet, ArrowUpRight
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { InfoTooltip } from '../components/finance/InfoTooltip'
import { useFinanceCalc } from '../hooks/useFinanceCalc'
import { useDividas } from '../hooks/useDividas'
import { useReceitas } from '../hooks/useReceitas'
import { useAportes } from '../hooks/useAportes'
import { formatCurrency, formatDate } from '../lib/utils'
import { PROJETOS } from '../lib/formatters'
import type { Projeto } from '../types/database'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { differenceInDays, parseISO, isAfter } from 'date-fns'

const PROJ_OPTIONS = [{ value: 'todos', label: 'Todos' }, ...PROJETOS]

export function Dashboard() {
  const [projeto, setProjeto] = useState<Projeto | 'todos'>('todos')
  const [mes, setMes] = useState<Date | null>(null)

  const calc = useFinanceCalc({ projeto, mes })
  const { data: dividas = [] } = useDividas()

  const dividasAbertas = dividas.filter(d => !d.quitada)
  const dividasVencendo = dividasAbertas
    .filter(d => d.data_vencimento && differenceInDays(parseISO(d.data_vencimento), new Date()) <= 7)
  const top3Dividas = dividasAbertas
    .sort((a, b) => {
      if (!a.data_vencimento) return 1
      if (!b.data_vencimento) return -1
      return parseISO(a.data_vencimento).getTime() - parseISO(b.data_vencimento).getTime()
    })
    .slice(0, 3)

  const reservaRestante = Math.max(0, calc.reservaSugerida - calc.reservaJaSeparada)
  const disponivelRestante = Math.max(0, calc.disponivelSugerido - calc.retiradaPessoal)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Painel Principal</h1>
          <p className="text-text-muted text-sm">Visão geral das finanças</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Filtro de projeto */}
        <div className="flex flex-wrap gap-2">
          {PROJ_OPTIONS.map(p => (
            <button
              key={p.value}
              onClick={() => setProjeto(p.value as Projeto | 'todos')}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors min-h-[44px] ${
                projeto === p.value
                  ? 'bg-brand text-white'
                  : 'bg-surface border border-border-main text-text-muted hover:text-text-main'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Filtro de mês */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMes(null)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors min-h-[44px] ${
              mes === null
                ? 'bg-brand text-white'
                : 'bg-surface border border-border-main text-text-muted hover:text-text-main'
            }`}
          >
            Todo período
          </button>
          <input
            type="month"
            value={mes ? format(mes, 'yyyy-MM') : ''}
            onChange={e => {
              if (!e.target.value) { setMes(null); return }
              const [y, m] = e.target.value.split('-').map(Number)
              setMes(new Date(y, m - 1, 1))
            }}
            className="h-11 px-3 rounded-full border border-border-main bg-surface text-text-main text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      {/* LINHA 1 — Capital e Operação */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="Total Aportado"
          tooltip="Dinheiro que você colocou no negócio para investir"
          value={calc.totalAportado}
          icon={<TrendingUp className="h-5 w-5" />}
          color="brand"
          loading={calc.isLoading}
        />
        <MetricCard
          title="Despesas do Negócio"
          tooltip="Gastos únicos realizados. Despesas reembolsadas não entram no total."
          value={calc.totalDespesas}
          icon={<TrendingDown className="h-5 w-5" />}
          color="danger"
          loading={calc.isLoading}
        />
        <MetricCard
          title="Receitas Recebidas"
          tooltip="Pagamentos de clientes que entraram no caixa"
          value={calc.totalReceitas}
          icon={<DollarSign className="h-5 w-5" />}
          color="success"
          loading={calc.isLoading}
        />
        <MetricCard
          title="Manutenção Acumulada"
          tooltip="Soma de todos os custos fixos mensais (cloud, internet, etc.) desde que foram criados"
          value={calc.totalManutencao}
          icon={<RefreshCw className="h-5 w-5" />}
          color="warning"
          loading={calc.isLoading}
        />
      </div>

      {/* LINHA 2 — Lucro */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Lucro Bruto */}
        <Card className="sm:col-span-1">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-text-muted" />
              <CardTitle className="text-sm text-text-muted font-medium">
                Lucro Bruto
                <InfoTooltip text="Receitas menos as despesas diretas do negócio. Se negativo, aparece como zero pois indica que ainda não cobriu os custos." />
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-text-main mb-2">{formatCurrency(calc.lucroBruto)}</p>
            <div className={`flex items-center gap-2 text-sm ${calc.receitaCobreDespesa ? 'text-success' : 'text-danger'}`}>
              {calc.receitaCobreDespesa
                ? <><CheckCircle2 className="h-4 w-4" /> Receita cobre as despesas</>
                : <><AlertTriangle className="h-4 w-4" /> Faltam {formatCurrency(calc.faltaParaCobrirDespesa)}</>
              }
            </div>
          </CardContent>
        </Card>

        {/* Lucro Líquido */}
        <Card className="sm:col-span-1">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-text-muted" />
              <CardTitle className="text-sm text-text-muted font-medium">
                Lucro Líquido
                <InfoTooltip text="Lucro Bruto menos os custos fixos mensais (manutenção). É o lucro real do negócio." />
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-text-main mb-2">{formatCurrency(calc.lucroLiquido)}</p>
            {calc.lucroBruto > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-text-muted">
                  <span>Bruto: {formatCurrency(calc.lucroBruto)}</span>
                  <span>Manutenção: -{formatCurrency(calc.totalManutencao)}</span>
                </div>
                <div className="h-2 rounded-full bg-border-main overflow-hidden">
                  <div
                    className="h-full rounded-full bg-success transition-all"
                    style={{ width: `${Math.min(100, (calc.lucroLiquido / calc.lucroBruto) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Reserva */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 text-warning">💰</div>
              <CardTitle className="text-sm text-text-muted font-medium">
                Reserva sugerida (20%)
                <InfoTooltip text="20% do lucro líquido deve ir para reserva de emergência." />
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-warning mb-2">{formatCurrency(calc.reservaSugerida)}</p>
            <div className="text-xs text-text-muted space-y-0.5">
              <p>Já separado: <span className="text-success">{formatCurrency(calc.reservaJaSeparada)}</span></p>
              <p>Restante: <span className="text-warning">{formatCurrency(reservaRestante)}</span></p>
            </div>
          </CardContent>
        </Card>

        {/* Disponível */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-text-muted" />
              <CardTitle className="text-sm text-text-muted font-medium">
                Disponível p/ você (80%)
                <InfoTooltip text="80% do lucro líquido é o que você pode retirar para uso pessoal ou reinvestimento." />
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-success mb-2">{formatCurrency(calc.disponivelSugerido)}</p>
            <div className="text-xs text-text-muted space-y-0.5">
              <p>Já retirado: <span className="text-text-main">{formatCurrency(calc.retiradaPessoal)}</span></p>
              <p>Restante: <span className="text-success">{formatCurrency(disponivelRestante)}</span></p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* LINHA 3 — Compromissos */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Caixa atual */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4 text-text-muted" />
              Caixa Atual
              <InfoTooltip text="Aportes + Receitas − Despesas − Manutenção − Saques. É o saldo real disponível." />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-3xl font-bold ${calc.caixaAtual >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatCurrency(calc.caixaAtual)}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-text-muted">
              <div>+ Aportes: <span className="text-text-main">{formatCurrency(calc.totalAportado)}</span></div>
              <div>+ Receitas: <span className="text-success">{formatCurrency(calc.totalReceitas)}</span></div>
              <div>− Despesas: <span className="text-danger">{formatCurrency(calc.totalDespesas)}</span></div>
              <div>− Manutenção: <span className="text-warning">{formatCurrency(calc.totalManutencao)}</span></div>
              <div>− Saques: <span className="text-text-main">{formatCurrency(calc.totalSaques)}</span></div>
            </div>
          </CardContent>
        </Card>

        {/* Dívidas */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className={`h-4 w-4 ${dividasVencendo.length > 0 ? 'text-danger' : 'text-text-muted'}`} />
              Dívidas em Aberto
              <InfoTooltip text="Total de dívidas ainda não quitadas. O valor mostra o quanto ainda falta pagar." />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-danger mb-3">{formatCurrency(calc.totalDividas)}</p>
            {top3Dividas.length === 0
              ? <p className="text-sm text-text-muted">Nenhuma dívida em aberto</p>
              : (
                <div className="space-y-2">
                  {top3Dividas.map(d => (
                    <div key={d.id} className="flex items-center justify-between text-sm">
                      <span className="text-text-muted truncate">{d.credor}</span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-danger font-medium">{formatCurrency(d.valor_total - d.valor_pago)}</span>
                        {d.data_vencimento && (
                          <Badge
                            variant={differenceInDays(parseISO(d.data_vencimento), new Date()) <= 7 ? 'destructive' : 'outline'}
                            className="text-xs"
                          >
                            {formatDate(d.data_vencimento)}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            }
          </CardContent>
        </Card>
      </div>

      {/* Alertas */}
      <ProximosPassos calc={calc} dividasVencendo={dividasVencendo} />

      {/* Gráficos */}
      <DashboardCharts projeto={projeto} />
    </div>
  )
}

function MetricCard({
  title, tooltip, value, icon, color, loading
}: {
  title: string; tooltip: string; value: number; icon: React.ReactNode; color: string; loading?: boolean
}) {
  const colorMap: Record<string, string> = {
    brand: 'text-brand-hover bg-brand/10',
    danger: 'text-danger bg-danger/10',
    success: 'text-success bg-success/10',
    warning: 'text-warning bg-warning/10',
  }
  const valColorMap: Record<string, string> = {
    brand: 'text-text-main',
    danger: 'text-danger',
    success: 'text-success',
    warning: 'text-warning',
  }

  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between mb-3">
          <div className={`p-2 rounded-lg ${colorMap[color]}`}>{icon}</div>
        </div>
        <p className="text-xs text-text-muted font-medium mb-1 flex items-center">
          {title}
          <InfoTooltip text={tooltip} />
        </p>
        {loading
          ? <div className="h-8 w-24 rounded bg-border-main animate-pulse" />
          : <p className={`text-2xl font-bold ${valColorMap[color]}`}>{formatCurrency(value)}</p>
        }
      </CardContent>
    </Card>
  )
}

function ProximosPassos({ calc, dividasVencendo }: { calc: ReturnType<typeof useFinanceCalc>; dividasVencendo: any[] }) {
  const alertas: Array<{ type: 'warning' | 'info' | 'danger'; message: string }> = []

  if (!calc.receitaCobreDespesa) {
    alertas.push({
      type: 'warning' as const,
      message: `Você ainda precisa receber ${formatCurrency(calc.faltaParaCobrirDespesa)} para cobrir o investimento feito`,
    })
  }

  if (calc.lucroLiquido > calc.reservaJaSeparada) {
    const falta = calc.reservaSugerida - calc.reservaJaSeparada
    if (falta > 0) {
      alertas.push({
        type: 'info' as const,
        message: `Considere separar ${formatCurrency(falta)} para reserva de emergência`,
      })
    }
  }

  dividasVencendo.forEach(d => {
    alertas.push({
      type: 'danger' as const,
      message: `Dívida com ${d.credor} vence em ${differenceInDays(parseISO(d.data_vencimento!), new Date())} dias (${formatCurrency(d.valor_total - d.valor_pago)})`,
    })
  })

  if (alertas.length === 0) return null

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Próximos passos sugeridos</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {alertas.map((a, i) => (
          <div
            key={i}
            className={`flex items-start gap-3 p-3 rounded-lg text-sm ${
              a.type === 'danger' ? 'bg-danger/10 text-danger border border-danger/20' :
              a.type === 'warning' ? 'bg-warning/10 text-warning border border-warning/20' :
              'bg-brand/10 text-brand-hover border border-brand/20'
            }`}
          >
            {a.type === 'danger' ? <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" /> :
             a.type === 'warning' ? <Clock className="h-4 w-4 flex-shrink-0 mt-0.5" /> :
             <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5" />}
            {a.message}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function DashboardCharts({ projeto }: { projeto: Projeto | 'todos' }) {
  const { data: chartData } = useQuery({
    queryKey: ['dashboard_charts', projeto],
    queryFn: async () => {
      const months = Array.from({ length: 6 }, (_, i) => {
        const d = startOfMonth(subMonths(new Date(), 5 - i))
        return {
          label: format(d, 'MMM', { locale: ptBR }),
          start: format(d, 'yyyy-MM-01'),
          end: format(new Date(d.getFullYear(), d.getMonth() + 1, 0), 'yyyy-MM-dd'),
        }
      })

      const results = await Promise.all(
        months.map(async m => {
          const [rec, desp] = await Promise.all([
            supabase.from('receitas').select('valor').gte('data', m.start).lte('data', m.end),
            supabase.from('despesas').select('valor, reembolsavel, reembolsado').gte('data', m.start).lte('data', m.end),
          ])
          const receita = (rec.data ?? []).reduce((s: number, r: { valor: number }) => s + Number(r.valor), 0)
          const despesa = (desp.data ?? [])
            .filter((d: { reembolsavel: boolean; reembolsado: boolean }) => !d.reembolsavel || !d.reembolsado)
            .reduce((s: number, d: { valor: number }) => s + Number(d.valor), 0)
          return { mes: m.label, Receitas: receita, Despesas: despesa }
        })
      )

      const despCat = await supabase.from('despesas').select('categoria, valor, reembolsavel, reembolsado')
      const catMap: Record<string, number> = {}
      ;(despCat.data ?? [])
        .filter((d: { reembolsavel: boolean; reembolsado: boolean }) => !d.reembolsavel || !d.reembolsado)
        .forEach((d: { categoria: string; valor: number }) => {
          catMap[d.categoria] = (catMap[d.categoria] ?? 0) + Number(d.valor)
        })
      const pieData = Object.entries(catMap).map(([name, value]) => ({ name, value }))

      const projData = await Promise.all(
        ['valen', 'gcs', 'trancas', 'pessoal'].map(async p => {
          const [rec, desp] = await Promise.all([
            supabase.from('receitas').select('valor').eq('projeto', p),
            supabase.from('despesas').select('valor').eq('projeto', p),
          ])
          return {
            projeto: p.charAt(0).toUpperCase() + p.slice(1),
            Receitas: (rec.data ?? []).reduce((s: number, r: { valor: number }) => s + Number(r.valor), 0),
            Despesas: (desp.data ?? []).reduce((s: number, d: { valor: number }) => s + Number(d.valor), 0),
          }
        })
      )

      return { lineData: results, pieData, projData }
    },
  })

  const PIE_COLORS = ['#0F3D3E', '#22C55E', '#F59E0B', '#EF4444', '#6366F1', '#EC4899', '#14B8A6']

  if (!chartData) return null

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Receitas vs Despesas (últimos 6 meses)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData.lineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" />
              <XAxis dataKey="mes" stroke="#9A9A9A" tick={{ fontSize: 12 }} />
              <YAxis stroke="#9A9A9A" tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
              <RTooltip
                contentStyle={{ background: '#1A1A1A', border: '1px solid #2A2A2A', borderRadius: 8 }}
                labelStyle={{ color: '#EDEDED' }}
                formatter={(v: unknown) => formatCurrency(Number(v))}
              />
              <Line type="monotone" dataKey="Receitas" stroke="#22C55E" strokeWidth={2} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="Despesas" stroke="#EF4444" strokeWidth={2} dot={{ r: 4 }} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#9A9A9A' }} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Despesas por categoria</CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.pieData.length === 0
            ? <p className="text-text-muted text-sm text-center py-8">Sem dados</p>
            : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={chartData.pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" nameKey="name">
                    {chartData.pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <RTooltip
                    contentStyle={{ background: '#1A1A1A', border: '1px solid #2A2A2A', borderRadius: 8 }}
                    formatter={(v: unknown) => formatCurrency(Number(v))}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#9A9A9A' }} />
                </PieChart>
              </ResponsiveContainer>
            )
          }
        </CardContent>
      </Card>

      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Comparativo entre projetos</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData.projData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" />
              <XAxis dataKey="projeto" stroke="#9A9A9A" tick={{ fontSize: 12 }} />
              <YAxis stroke="#9A9A9A" tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
              <RTooltip
                contentStyle={{ background: '#1A1A1A', border: '1px solid #2A2A2A', borderRadius: 8 }}
                formatter={(v: unknown) => formatCurrency(Number(v))}
              />
              <Bar dataKey="Receitas" fill="#22C55E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Despesas" fill="#EF4444" radius={[4, 4, 0, 0]} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#9A9A9A' }} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
