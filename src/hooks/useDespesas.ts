import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Despesa, Projeto } from '../types/database'

const TABLE = 'despesas'

export function useDespesas(projeto?: Projeto | 'todos') {
  return useQuery({
    queryKey: ['despesas', projeto],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let q = (supabase.from(TABLE) as any).select('*').order('data', { ascending: false })
      if (projeto && projeto !== 'todos') q = q.eq('projeto', projeto)
      const { data, error } = await q
      if (error) throw error
      return data as Despesa[]
    },
  })
}

export function useCreateDespesa() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (despesa: Omit<Despesa, 'id' | 'created_at' | 'updated_at'>) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any).insert(despesa).select().single()
      if (error) throw error
      return data as Despesa
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['despesas'] }),
  })
}

export function useUpdateDespesa() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Despesa> & { id: string }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any).update(updates).eq('id', id).select().single()
      if (error) throw error
      return data as Despesa
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['despesas'] }),
  })
}

export function useDeleteDespesa() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from(TABLE) as any).delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['despesas'] }),
  })
}
