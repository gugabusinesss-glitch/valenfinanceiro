import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Receita, Projeto } from '../types/database'

const TABLE = 'receitas'

export function useReceitas(projeto?: Projeto | 'todos') {
  return useQuery({
    queryKey: ['receitas', projeto],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let q = (supabase.from(TABLE) as any).select('*').order('data', { ascending: false })
      if (projeto && projeto !== 'todos') q = q.eq('projeto', projeto)
      const { data, error } = await q
      if (error) throw error
      return data as Receita[]
    },
  })
}

export function useCreateReceita() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (receita: Omit<Receita, 'id' | 'created_at' | 'updated_at'>) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any).insert(receita).select().single()
      if (error) throw error
      return data as Receita
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['receitas'] }),
  })
}

export function useUpdateReceita() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Receita> & { id: string }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any).update(updates).eq('id', id).select().single()
      if (error) throw error
      return data as Receita
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['receitas'] }),
  })
}

export function useDeleteReceita() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from(TABLE) as any).delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['receitas'] }),
  })
}
