import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Aporte, Projeto } from '../types/database'

const TABLE = 'aportes'

export function useAportes(projeto?: Projeto | 'todos') {
  return useQuery({
    queryKey: ['aportes', projeto],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let q = (supabase.from(TABLE) as any).select('*').order('data', { ascending: false })
      if (projeto && projeto !== 'todos') q = q.eq('projeto', projeto)
      const { data, error } = await q
      if (error) throw error
      return data as Aporte[]
    },
  })
}

export function useCreateAporte() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (aporte: Omit<Aporte, 'id' | 'created_at' | 'updated_at'>) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any).insert(aporte).select().single()
      if (error) throw error
      return data as Aporte
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['aportes'] }),
  })
}

export function useUpdateAporte() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Aporte> & { id: string }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any).update(updates).eq('id', id).select().single()
      if (error) throw error
      return data as Aporte
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['aportes'] }),
  })
}

export function useDeleteAporte() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from(TABLE) as any).delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['aportes'] }),
  })
}
