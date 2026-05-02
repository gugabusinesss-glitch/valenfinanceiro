import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Saque } from '../types/database'

const TABLE = 'saques'

export function useSaques() {
  return useQuery({
    queryKey: ['saques'],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any)
        .select('*')
        .order('data', { ascending: false })
      if (error) throw error
      return data as Saque[]
    },
  })
}

export function useCreateSaque() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (saque: Omit<Saque, 'id' | 'created_at'>) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from(TABLE) as any).insert(saque).select().single()
      if (error) throw error
      return data as Saque
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['saques'] }),
  })
}

export function useDeleteSaque() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from(TABLE) as any).delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['saques'] }),
  })
}
