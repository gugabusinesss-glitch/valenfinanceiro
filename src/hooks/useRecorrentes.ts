import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { CustoRecorrente, Projeto } from '../types/database'

const TABLE = 'custos_recorrentes'

export function useRecorrentes(projeto?: Projeto | 'todos') {
  return useQuery({
    queryKey: ['recorrentes', projeto],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let q = (supabase.from(TABLE) as any).select('*').order('nome', { ascending: true })
      if (projeto && projeto !== 'todos') q = q.eq('projeto', projeto)
      const { data, error } = await q
      if (error) throw error
      return data as CustoRecorrente[]
    },
  })
}

export function useCreateRecorrente() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (custo: Omit<CustoRecorrente, 'id' | 'created_at' | 'updated_at'>) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any).insert(custo).select().single()
      if (error) throw error
      return data as CustoRecorrente
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recorrentes'] }),
  })
}

export function useUpdateRecorrente() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<CustoRecorrente> & { id: string }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any).update(updates).eq('id', id).select().single()
      if (error) throw error
      return data as CustoRecorrente
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recorrentes'] }),
  })
}

export function useDeleteRecorrente() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from(TABLE) as any).delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recorrentes'] }),
  })
}
