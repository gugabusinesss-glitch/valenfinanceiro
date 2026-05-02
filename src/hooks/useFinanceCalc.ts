import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { diffMonths } from '../lib/utils'
import type { Projeto } from '../types/database'

export interface FinanceCalc {
  totalAportado: number
  totalDespesas: number
  totalReceitas: number
  totalManutencao: number
  totalDividas: number
  totalSaques: number
  lucroBruto: number
  lucroLiquido: number
  reservaSugerida: number
  disponivelSugerido: number
  caixaAtual: number
  receitaCobreDespesa: boolean
  faltaParaCobrirDespesa: number
  reservaJaSeparada: number
  retiradaPessoal: number
}

interface UseFinanceCalcOptions {
  projeto?: Projeto | 'todos'
  mes?: Date | null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string) => supabase.from(table) as any

function useAllData(projeto?: Projeto | 'todos', mes?: Date | null) {
  const mesFilter = mes
    ? {
        start: new Date(mes.getFullYear(), mes.getMonth(), 1).toISOString().split('T')[0],
        end: new Date(mes.getFullYear(), mes.getMonth() + 1, 0).toISOString().split('T')[0],
      }
    : null

  const projetoFilter = projeto && projeto !== 'todos' ? projeto : null

  return useQuery({
    queryKey: ['finance_calc', projeto, mes?.toISOString()],
    queryFn: async () => {
      const buildQuery = (table: string, dateCol = 'data') => {
        let q = db(table).select('*')
        if (projetoFilter && table !== 'saques' && table !== 'dividas' && table !== 'pagamentos_dividas') {
          q = q.eq('projeto', projetoFilter)
        }
        if (mesFilter && dateCol) {
          q = q.gte(dateCol, mesFilter.start).lte(dateCol, mesFilter.end)
        }
        return q
      }

      const [aportes, despesas, recorrentes, receitas, dividas, saques] = await Promise.all([
        buildQuery('aportes').then((r: { data: unknown; error: unknown }) => { if (r.error) throw r.error; return r.data }),
        buildQuery('despesas').then((r: { data: unknown; error: unknown }) => { if (r.error) throw r.error; return r.data }),
        db('custos_recorrentes').select('*').then((r: { data: unknown; error: unknown }) => { if (r.error) throw r.error; return r.data }),
        buildQuery('receitas').then((r: { data: unknown; error: unknown }) => { if (r.error) throw r.error; return r.data }),
        db('dividas').select('*').then((r: { data: unknown; error: unknown }) => { if (r.error) throw r.error; return r.data }),
        db('saques').select('*').then((r: { data: unknown; error: unknown }) => { if (r.error) throw r.error; return r.data }),
      ])

      return { aportes, despesas, recorrentes, receitas, dividas, saques }
    },
  })
}

export function useFinanceCalc({ projeto, mes }: UseFinanceCalcOptions = {}): FinanceCalc & { isLoading: boolean } {
  const { data, isLoading } = useAllData(projeto, mes)

  return useMemo(() => {
    const zero: FinanceCalc = {
      totalAportado: 0, totalDespesas: 0, totalReceitas: 0, totalManutencao: 0,
      totalDividas: 0, totalSaques: 0, lucroBruto: 0, lucroLiquido: 0,
      reservaSugerida: 0, disponivelSugerido: 0, caixaAtual: 0,
      receitaCobreDespesa: true, faltaParaCobrirDespesa: 0,
      reservaJaSeparada: 0, retiradaPessoal: 0,
    }

    if (!data) return { ...zero, isLoading }

    const { aportes, despesas, recorrentes, receitas, dividas, saques } = data as {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      aportes: any[]; despesas: any[]; recorrentes: any[]; receitas: any[]; dividas: any[]; saques: any[]
    }

    const totalAportado = aportes.reduce((s, a) => s + Number(a.valor), 0)

    const totalDespesas = despesas
      .filter(d => !d.reembolsavel || !d.reembolsado)
      .reduce((s, d) => s + Number(d.valor), 0)

    const totalReceitas = receitas.reduce((s, r) => s + Number(r.valor), 0)

    const hoje = new Date()
    const totalManutencao = recorrentes.reduce((s, c) => {
      if (!c.ativo) return s
      const inicio = new Date(c.data_inicio)
      const fim = c.data_fim ? new Date(c.data_fim) : hoje
      const endRef = fim < hoje ? fim : hoje
      const meses = diffMonths(inicio, endRef)
      return s + Number(c.valor_mensal) * meses
    }, 0)

    const totalDividas = dividas
      .filter(d => !d.quitada)
      .reduce((s, d) => s + (Number(d.valor_total) - Number(d.valor_pago)), 0)

    const totalSaques = saques.reduce((s, saque) => s + Number(saque.valor), 0)

    const lucroBruto = Math.max(0, totalReceitas - totalDespesas)
    const lucroLiquido = Math.max(0, lucroBruto - totalManutencao)
    const reservaSugerida = lucroLiquido * 0.20
    const disponivelSugerido = lucroLiquido * 0.80

    const caixaAtual = totalAportado + totalReceitas - totalDespesas - totalManutencao - totalSaques

    const receitaCobreDespesa = totalReceitas >= totalDespesas
    const faltaParaCobrirDespesa = receitaCobreDespesa ? 0 : totalDespesas - totalReceitas

    const reservaJaSeparada = saques
      .filter(s => s.destino === 'reserva')
      .reduce((sum, s) => sum + Number(s.valor), 0)

    const retiradaPessoal = saques
      .filter(s => s.destino === 'pessoal')
      .reduce((sum, s) => sum + Number(s.valor), 0)

    return {
      totalAportado, totalDespesas, totalReceitas, totalManutencao,
      totalDividas, totalSaques, lucroBruto, lucroLiquido,
      reservaSugerida, disponivelSugerido, caixaAtual,
      receitaCobreDespesa, faltaParaCobrirDespesa,
      reservaJaSeparada, retiradaPessoal, isLoading,
    }
  }, [data, isLoading])
}
