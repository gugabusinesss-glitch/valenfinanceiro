import { useState } from 'react'
import { format, subMonths, startOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { useFinanceCalc } from '../hooks/useFinanceCalc'
import { formatCurrency } from '../lib/utils'
import { PROJETOS } from '../lib/formatters'
import type { Projeto } from '../types/database'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell,
} from 'recharts'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'

const PROJ_OPTIONS = [{ value: 'todos', label: 'Todos' }, ...PROJETOS]

export function Relatorio() {
  const [projeto, setProjeto] = useState<Projeto | 'todos'>('todos')
  const [mesesExibir, setMesesExibir] = useState(6)

  const calc = useFinanceCalc({ projeto })

  const { data: chartData } = useQuery({
    queryKey: ['relatorio_charts', projeto, mesesExibir],
    queryFn: async () => {
      const months = Array.from({ length: mesesExibir }, (_, i) => {
        const d = startOfMonth(subMonths(new Date(), mesesExibir - 1 - i))
        return {
          label: format(d, "MMM'/'yy", { locale: ptBR }),
          start: format(d, 'yyyy-MM-01'),
          end: format(new Date(d.getFullYear(), d.getMonth() + 1, 0), 'yyyy-MM-dd'),
        }
      })

      const results = await Promise.all(months.map(async m => {
        const [rec, desp, aport] = await Promise.all([
          supabase.from('receitas').select('valor').gte('data', m.start).lte('data', m.end),
          supabase.from('despesas').select('valor, reembolsavel, reembolsado').gte('data', m.start).lte('data', m.end),
          supabase.from('aportes').select('valor').gte('data', m.start).lte('data', m.end),
        ])
        const receita = (rec.data ?? []).reduce((s: number, r: { valor: number }) => s + Number(r.valor), 0)
        const despesa = (desp.data ?? [])
          .filter((d: { reembolsavel: boolean; reembolsado: boolean }) => !d.reembolsavel || !d.reembolsado)
          .reduce((s: number, d: { valor: number }) => s + Number(d.valor), 0)
        const aporte = (aport.data ?? []).reduce((s: number, a: { valor: number }) => s + Number(a.valor), 0)
        return { mes: m.label, Receitas: receita, Despesas: despesa, Aportes: aporte, Lucro: Math.max(0, receita - despesa) }
      }))

      return results
    },
  })

  const PIE_COLORS = ['#0F3D3E', '#22C55E', '#F59E0B', '#EF4444', '#6366F1', '#EC4899']

  const pizzaData = [
    { name: 'Despesas', value: calc.totalDespesas },
    { name: 'Manutenção', value: calc.totalManutencao },
    { name: 'Reserva já sep.', value: calc.reservaJaSeparada },
    { name: 'Retirada pessoal', value: calc.retiradaPessoal },
  ].filter(d => d.value > 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-main">Relatório Financeiro</h1>
        <p className="text-text-muted text-sm">Visão consolidada do período</p>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="flex flex-wrap gap-2">
          {PROJ_OPTIONS.map(p => (
            <button key={p.value} onClick={() => setProjeto(p.value as Projeto | 'todos')}
              className={`px-3 py-1.5 rounded-full text-sm transition-colors ${projeto === p.value ? 'bg-brand text-white' : 'bg-surface border border-border-main text-text-muted hover:text-text-main'}`}>
              {p.label}
            </button>
          ))}
        </div>
        <select
          value={mesesExibir}
          onChange={e => setMesesExibir(Number(e.target.value))}
          className="h-10 px-3 rounded-lg border border-border-main bg-surface text-text-main text-sm focus:outline-none"
        >
          <option value={3}>Últimos 3 meses</option>
          <option value={6}>Últimos 6 meses</option>
          <option value={12}>Últimos 12 meses</option>
        </select>
      </div>

      {/* Totalizadores */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total aportado', value: calc.totalAportado, color: 'text-text-main' },
          { label: 'Total em receitas', value: calc.totalReceitas, color: 'text-success' },
          { label: 'Total em despesas', value: calc.totalDespesas, color: 'text-danger' },
          { label: 'Lucro líquido', value: calc.lucroLiquido, color: 'text-success' },
        ].map(item => (
          <Card key={item.label}>
            <CardContent className="pt-5">
              <p className="text-xs text-text-muted mb-1">{item.label}</p>
              <p className={`text-xl font-bold ${item.color}`}>{formatCurrency(item.value)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Gráfico de linha — evolução mensal */}
      {chartData && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Evolução mensal: Receitas, Despesas e Lucro</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" />
                  <XAxis dataKey="mes" stroke="#9A9A9A" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#9A9A9A" tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} />
                  <RTooltip
                    contentStyle={{ background: '#1A1A1A', border: '1px solid #2A2A2A', borderRadius: 8 }}
                    formatter={(v: unknown) => formatCurrency(Number(v))}
                  />
                  <Line type="monotone" dataKey="Receitas" stroke="#22C55E" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Despesas" stroke="#EF4444" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Lucro" stroke="#0F3D3E" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="Aportes" stroke="#F59E0B" strokeWidth={1.5} dot={{ r: 2 }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#9A9A9A' }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Receitas vs Despesas por mês</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A" />
                    <XAxis dataKey="mes" stroke="#9A9A9A" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#9A9A9A" tick={{ fontSize: 10 }} tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} />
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

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Distribuição de onde foi o dinheiro</CardTitle>
              </CardHeader>
              <CardContent>
                {pizzaData.length === 0
                  ? <p className="text-text-muted text-sm text-center py-8">Sem dados suficientes</p>
                  : (
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie data={pizzaData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" nameKey="name">
                          {pizzaData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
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
          </div>
        </>
      )}

      {/* Tabela resumo de destino do lucro */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Resumo: Onde foi o lucro líquido</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { label: 'Lucro Líquido total gerado', value: calc.lucroLiquido, color: 'text-success', bar: true, total: calc.lucroLiquido },
              { label: 'Separado como reserva (meta: 20%)', value: calc.reservaJaSeparada, color: 'text-warning', bar: true, total: calc.lucroLiquido },
              { label: 'Retirado para uso pessoal', value: calc.retiradaPessoal, color: 'text-success', bar: true, total: calc.lucroLiquido },
              { label: 'Disponível para retirar ainda', value: Math.max(0, calc.disponivelSugerido - calc.retiradaPessoal), color: 'text-text-main', bar: false, total: calc.lucroLiquido },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-text-muted">{item.label}</span>
                    <span className={`font-semibold ${item.color}`}>{formatCurrency(item.value)}</span>
                  </div>
                  {item.bar && item.total > 0 && (
                    <div className="h-1.5 rounded-full bg-border-main overflow-hidden">
                      <div className="h-full rounded-full bg-current opacity-40" style={{ width: `${Math.min(100, (item.value / item.total) * 100)}%`, color: item.color === 'text-success' ? '#22C55E' : item.color === 'text-warning' ? '#F59E0B' : '#EDEDED' }} />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
