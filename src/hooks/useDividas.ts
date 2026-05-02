import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Divida, PagamentoDivida } from '../types/database'

export function useDividas() {
  return useQuery({
    queryKey: ['dividas'],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from('dividas') as any)
        .select('*')
        .order('data_vencimento', { ascending: true, nullsFirst: false })
      if (error) throw error
      return data as Divida[]
    },
  })
}

export function useCreateDivida() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (divida: Omit<Divida, 'id' | 'created_at' | 'updated_at' | 'quitada'>) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from('dividas') as any).insert(divida).select().single()
      if (error) throw error
      return data as Divida
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dividas'] }),
  })
}

export function useUpdateDivida() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Divida> & { id: string }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from('dividas') as any).update(updates).eq('id', id).select().single()
      if (error) throw error
      return data as Divida
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dividas'] }),
  })
}

export function useDeleteDivida() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from('dividas') as any).delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dividas'] }),
  })
}

export function usePagamentosDivida(dividaId?: string) {
  return useQuery({
    queryKey: ['pagamentos_dividas', dividaId],
    queryFn: async () => {
      if (!dividaId) return []
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from('pagamentos_dividas') as any)
        .select('*')
        .eq('divida_id', dividaId)
        .order('data', { ascending: false })
      if (error) throw error
      return data as PagamentoDivida[]
    },
    enabled: !!dividaId,
  })
}

export function useRegistrarPagamento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (pagamento: Omit<PagamentoDivida, 'id' | 'created_at'>) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from('pagamentos_dividas') as any).insert(pagamento).select().single()
      if (error) throw error
      return data as PagamentoDivida
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dividas'] })
      qc.invalidateQueries({ queryKey: ['pagamentos_dividas'] })
    },
  })
}
