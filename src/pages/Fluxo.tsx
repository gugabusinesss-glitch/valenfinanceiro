import { format } from 'date-fns'
import {
  TrendingUp, TrendingDown, DollarSign, RefreshCw, Wallet,
  Copy, CheckCircle2, AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { useFinanceCalc } from '../hooks/useFinanceCalc'
import { useDespesas } from '../hooks/useDespesas'
import { useRecorrentes } from '../hooks/useRecorrentes'
import { formatCurrency, diffMonths } from '../lib/utils'
import { CATEGORIAS_DESPESA } from '../lib/formatters'
import type { CategoriaDespesa } from '../types/database'

const CAT_ICONS: Record<CategoriaDespesa, string> = {
  treinamento: '🎓',
  ferramentas: '🔧',
  material_escritorio: '📋',
  transporte: '🚗',
  alimentacao: '🍔',
  servicos: '🛠️',
  outros: '📦',
}

const REC_ICONS: Record<string, string> = {
  cloud: '☁️',
  internet: '🌐',
  ferramentas: '🔧',
  assinaturas: '📱',
  outros: '📦',
}

export function Fluxo() {
  const calc = useFinanceCalc()
  const { data: despesas = [] } = useDespesas()
  const { data: recorrentes = [] } = useRecorrentes()

  const catMap = despesas
    .filter(d => !d.reembolsavel || !d.reembolsado)
    .reduce((acc, d) => {
      acc[d.categoria] = (acc[d.categoria] ?? 0) + Number(d.valor)
      return acc
    }, {} as Record<string, number>)

  const catBreakdown = CATEGORIAS_DESPESA
    .filter(c => (catMap[c.value] ?? 0) > 0)
    .map(c => ({ key: c.value as CategoriaDespesa, label: c.label, total: catMap[c.value] }))

  const hoje = new Date()
  const recBreakdown = recorrentes
    .filter(r => r.ativo)
    .map(r => {
      const inicio = new Date(r.data_inicio)
      const fim = r.data_fim ? new Date(r.data_fim) : hoje
      const meses = diffMonths(inicio, fim < hoje ? fim : hoje)
      return { ...r, totalAcumulado: Number(r.valor_mensal) * meses }
    })
    .filter(r => r.totalAcumulado > 0)

  const reservaPct = calc.reservaSugerida > 0
    ? Math.min(100, (calc.reservaJaSeparada / calc.reservaSugerida) * 100)
    : 0
  const dispPct = calc.disponivelSugerido > 0
    ? Math.min(100, (calc.retiradaPessoal / calc.disponivelSugerido) * 100)
    : 0

  function copiarResumo() {
    const data = format(new Date(), 'dd/MM/yyyy')
    const linhas = [
      `📊 RESUMO FINANCEIRO — ${data}`,
      '',
      `💰 Capital investido: ${formatCurrency(calc.totalAportado)}`,
      `📈 Receitas recebidas: ${formatCurrency(calc.totalReceitas)}`,
      `📉 Despesas do negócio: ${formatCurrency(calc.totalDespesas)}`,
      ...catBreakdown.map(c => `   • ${c.label}: ${formatCurrency(c.total)}`),
      '',
      `📊 Lucro Bruto: ${formatCurrency(calc.lucroBruto)}`,
      `🔧 Manutenção acumulada: ${formatCurrency(calc.totalManutencao)}`,
      `✅ Lucro Líquido: ${formatCurrency(calc.lucroLiquido)}`,
      '',
      `🏦 Reserva (20%): ${formatCurrency(calc.reservaSugerida)}`,
      `🎯 Disponível para você (80%): ${formatCurrency(calc.disponivelSugerido)}`,
      `💵 Caixa atual: ${formatCurrency(calc.caixaAtual)}`,
    ]
    navigator.clipboard.writeText(linhas.join('\n'))
    toast.success('Resumo copiado! Cole no WhatsApp ou e-mail.')
  }

  return (
    <div className="max-w-xl mx-auto pb-28">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Fluxo do Dinheiro</h1>
          <p className="text-text-muted text-sm">O caminho do dinheiro, passo a passo</p>
        </div>
        <Button variant="outline" size="sm" onClick={copiarResumo} className="gap-2 flex-shrink-0">
          <Copy className="h-4 w-4" />
          <span className="hidden sm:inline">Copiar Resumo</span>
        </Button>
      </div>

      <div className="space-y-0">
        {/* Passo 1: Aportes */}
        <StepCard
          num={1}
          icon={<TrendingUp className="h-5 w-5" />}
          label="Capital Investido"
          sub="Aportes feitos no negócio"
          value={calc.totalAportado}
          borderColor="border-brand"
          iconBg="bg-brand/20 text-brand-hover"
          valueColor="text-text-main"
        />

        <Conector op="+" opColor="text-success" />

        {/* Passo 2: Receitas */}
        <StepCard
          num={2}
          icon={<DollarSign className="h-5 w-5" />}
          label="Receitas Recebidas"
          sub="Pagamentos de clientes"
          value={calc.totalReceitas}
          borderColor="border-success"
          iconBg="bg-success/10 text-success"
          valueColor="text-success"
        />

        <Conector op="−" opColor="text-danger" />

        {/* Passo 3: Despesas */}
        <StepCard
          num={3}
          icon={<TrendingDown className="h-5 w-5" />}
          label="Despesas do Negócio"
          sub="Gastos com o negócio"
          value={calc.totalDespesas}
          borderColor="border-danger"
          iconBg="bg-danger/10 text-danger"
          valueColor="text-danger"
          breakdown={catBreakdown.map(c => ({
            label: `${CAT_ICONS[c.key]} ${c.label}`,
            value: c.total,
          }))}
        />

        <Conector op="=" opColor="text-text-muted" />

        {/* Resultado: Lucro Bruto */}
        <Card className="border-2 border-border-main">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-text-muted uppercase tracking-wide font-medium">Lucro Bruto</p>
                <p className="text-2xl font-bold text-text-main mt-0.5">{formatCurrency(calc.lucroBruto)}</p>
              </div>
              {calc.receitaCobreDespesa
                ? <span className="flex items-center gap-1 text-success text-sm font-medium"><CheckCircle2 className="h-4 w-4" />Coberto</span>
                : <span className="flex items-center gap-1 text-danger text-sm font-medium"><AlertTriangle className="h-4 w-4" />Déficit</span>
              }
            </div>
            {!calc.receitaCobreDespesa && calc.faltaParaCobrirDespesa > 0 && (
              <p className="text-xs text-danger mt-1">Faltam {formatCurrency(calc.faltaParaCobrirDespesa)} em receitas para cobrir as despesas</p>
            )}
          </CardContent>
        </Card>

        <Conector op="−" opColor="text-warning" />

        {/* Passo 4: Manutenção */}
        <StepCard
          num={4}
          icon={<RefreshCw className="h-5 w-5" />}
          label="Manutenção Mensal"
          sub="Custos fixos acumulados"
          value={calc.totalManutencao}
          borderColor="border-warning"
          iconBg="bg-warning/10 text-warning"
          valueColor="text-warning"
          breakdown={recBreakdown.map(r => ({
            label: `${REC_ICONS[r.categoria] ?? '📦'} ${r.nome} (R$ ${r.valor_mensal}/mês)`,
            value: r.totalAcumulado,
          }))}
        />

        <Conector op="=" opColor="text-text-muted" />

        {/* Resultado: Lucro Líquido */}
        <Card className={`border-2 ${calc.lucroLiquido > 0 ? 'border-success' : 'border-border-main'}`}>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-text-muted uppercase tracking-wide font-medium">Lucro Líquido</p>
            <p className={`text-3xl font-bold mt-0.5 ${calc.lucroLiquido > 0 ? 'text-success' : 'text-text-main'}`}>
              {formatCurrency(calc.lucroLiquido)}
            </p>
            <p className="text-xs text-text-muted mt-1">O que sobrou de verdade</p>
          </CardContent>
        </Card>

        <Conector op="↓" opColor="text-text-muted" />

        {/* Passo 5: Reserva 20% */}
        <StepCard
          num={5}
          icon={<span className="text-lg leading-none">🏦</span>}
          label="Reserva de Emergência (20%)"
          sub="Para segurança financeira"
          value={calc.reservaSugerida}
          borderColor="border-warning"
          iconBg="bg-warning/10 text-warning"
          valueColor="text-warning"
          progress={{
            atual: calc.reservaJaSeparada,
            percent: reservaPct,
            barColor: 'bg-warning',
            label: `Já separado: ${formatCurrency(calc.reservaJaSeparada)}`,
          }}
        />

        <Conector op="↓" opColor="text-text-muted" />

        {/* Passo 6: Disponível 80% */}
        <StepCard
          num={6}
          icon={<Wallet className="h-5 w-5" />}
          label="Disponível para Você (80%)"
          sub="Sua retirada pessoal"
          value={calc.disponivelSugerido}
          borderColor="border-success"
          iconBg="bg-success/10 text-success"
          valueColor="text-success"
          progress={{
            atual: calc.retiradaPessoal,
            percent: dispPct,
            barColor: 'bg-success',
            label: `Já retirado: ${formatCurrency(calc.retiradaPessoal)}`,
          }}
        />
      </div>

      {/* Caixa atual no final */}
      <div className="mt-4 p-4 rounded-xl bg-surface border border-border-main">
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-muted">Caixa atual (saldo real)</p>
          <p className={`text-xl font-bold ${calc.caixaAtual >= 0 ? 'text-success' : 'text-danger'}`}>
            {formatCurrency(calc.caixaAtual)}
          </p>
        </div>
        <p className="text-xs text-text-muted mt-1">Aportes + Receitas − Despesas − Manutenção − Saques</p>
      </div>
    </div>
  )
}

interface StepCardProps {
  num: number
  icon: React.ReactNode
  label: string
  sub: string
  value: number
  borderColor: string
  iconBg: string
  valueColor: string
  breakdown?: { label: string; value: number }[]
  progress?: { atual: number; percent: number; barColor: string; label: string }
}

function StepCard({ num, icon, label, sub, value, borderColor, iconBg, valueColor, breakdown, progress }: StepCardProps) {
  return (
    <Card className={`border-l-4 ${borderColor}`}>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-lg ${iconBg} flex-shrink-0 mt-0.5`}>{icon}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs text-text-muted font-mono">Passo {num}</span>
                <p className="font-semibold text-text-main text-sm">{label}</p>
                <p className="text-xs text-text-muted">{sub}</p>
              </div>
              <p className={`text-xl font-bold ${valueColor} flex-shrink-0`}>{formatCurrency(value)}</p>
            </div>

            {breakdown && breakdown.length > 0 && (
              <div className="mt-3 pt-3 border-t border-border-main space-y-1.5">
                {breakdown.map((b, i) => (
                  <div key={i} className="flex justify-between text-xs">
                    <span className="text-text-muted">{b.label}</span>
                    <span className="font-medium text-text-main">{formatCurrency(b.value)}</span>
                  </div>
                ))}
              </div>
            )}

            {progress && (
              <div className="mt-3">
                <div className="h-2 rounded-full bg-border-main overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${progress.barColor}`}
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-text-muted mt-1">
                  <span>{progress.label}</span>
                  <span>{Math.round(progress.percent)}%</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function Conector({ op, opColor = 'text-text-muted' }: { op: string; opColor?: string }) {
  return (
    <div className="flex items-center justify-center py-1.5">
      <div className="flex flex-col items-center gap-0.5">
        <div className="w-px h-3 bg-border-main" />
        <span className={`text-base font-bold ${opColor}`}>{op}</span>
        <div className="w-px h-3 bg-border-main" />
      </div>
    </div>
  )
}
