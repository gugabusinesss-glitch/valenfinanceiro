import { useState } from 'react'
import { Plus, Pencil, Trash2, CheckCircle2, XCircle } from 'lucide-react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent } from '../components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { DeleteConfirmDialog } from '../components/finance/DeleteConfirmDialog'
import { CurrencyInput } from '../components/finance/CurrencyInput'
import { InfoTooltip } from '../components/finance/InfoTooltip'
import { useRecorrentes, useCreateRecorrente, useUpdateRecorrente, useDeleteRecorrente } from '../hooks/useRecorrentes'
import { formatCurrency } from '../lib/utils'
import { PROJETOS, CATEGORIAS_RECORRENTE, PROJETO_COLORS, labelProjeto, labelCategoriaRecorrente } from '../lib/formatters'
import { diffMonths } from '../lib/utils'
import type { CustoRecorrente, Projeto } from '../types/database'

const schema = z.object({
  nome: z.string().min(1, 'Informe o nome do serviço'),
  valor_mensal: z.number().positive('O valor precisa ser maior que zero'),
  categoria: z.enum(['cloud', 'internet', 'ferramentas', 'assinaturas', 'outros']),
  data_inicio: z.string().min(1, 'Informe a data de início'),
  data_fim: z.string().optional(),
  ativo: z.boolean(),
  projeto: z.enum(['valen', 'gcs', 'trancas', 'pessoal', 'outro']),
})
type FormData = z.infer<typeof schema>

export function Recorrentes() {
  const [projetoFiltro, setProjetoFiltro] = useState<Projeto | 'todos'>('todos')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editando, setEditando] = useState<CustoRecorrente | null>(null)
  const [deletando, setDeletando] = useState<string | null>(null)

  const { data: recorrentes = [], isLoading } = useRecorrentes(projetoFiltro)
  const criar = useCreateRecorrente()
  const atualizar = useUpdateRecorrente()
  const excluir = useDeleteRecorrente()

  const { register, handleSubmit, control, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: { projeto: 'valen', data_inicio: format(new Date(), 'yyyy-MM-dd'), ativo: true, categoria: 'cloud' },
  })

  function abrirNovo() {
    setEditando(null)
    reset({ projeto: 'valen', data_inicio: format(new Date(), 'yyyy-MM-dd'), ativo: true, categoria: 'cloud', valor_mensal: 0, nome: '' })
    setDialogOpen(true)
  }

  function abrirEditar(c: CustoRecorrente) {
    setEditando(c)
    reset({ nome: c.nome, valor_mensal: c.valor_mensal, categoria: c.categoria, data_inicio: c.data_inicio, data_fim: c.data_fim ?? '', ativo: c.ativo, projeto: c.projeto })
    setDialogOpen(true)
  }

  const onSubmit = async (data: FormData) => {
    const payload = { ...data, data_fim: data.data_fim || null }
    try {
      if (editando) {
        await atualizar.mutateAsync({ id: editando.id, ...payload })
        toast.success('Custo fixo atualizado!')
      } else {
        await criar.mutateAsync(payload)
        toast.success('Custo fixo registrado!')
      }
      setDialogOpen(false)
    } catch {
      toast.error('Não foi possível salvar. Tente novamente.')
    }
  }

  const confirmarExclusao = async () => {
    if (!deletando) return
    try {
      await excluir.mutateAsync(deletando)
      toast.success('Custo fixo excluído.')
      setDeletando(null)
    } catch {
      toast.error('Não foi possível excluir.')
    }
  }

  function calcMeses(c: CustoRecorrente): number {
    const inicio = new Date(c.data_inicio)
    const fim = c.data_fim ? new Date(c.data_fim) : new Date()
    const endRef = fim < new Date() ? fim : new Date()
    return diffMonths(inicio, endRef)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Custos Fixos</h1>
          <p className="text-text-muted text-sm">Serviços e assinaturas mensais</p>
        </div>
        <Button onClick={abrirNovo} className="gap-2">
          <Plus className="h-4 w-4" /> Adicionar custo fixo
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[{ value: 'todos', label: 'Todos' }, ...PROJETOS].map(p => (
          <button key={p.value} onClick={() => setProjetoFiltro(p.value as Projeto | 'todos')}
            className={`px-3 py-1.5 rounded-full text-sm transition-colors ${projetoFiltro === p.value ? 'bg-brand text-white' : 'bg-surface border border-border-main text-text-muted hover:text-text-main'}`}>
            {p.label}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-text-muted">Carregando...</div>
          ) : recorrentes.length === 0 ? (
            <div className="p-8 text-center text-text-muted">Nenhum custo fixo encontrado</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-main">
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Nome</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Categoria</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Projeto</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Início</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Status</th>
                    <th className="text-right px-4 py-3 text-text-muted font-medium">Mensal</th>
                    <th className="text-right px-4 py-3 text-text-muted font-medium">
                      Total acumulado
                      <InfoTooltip text="Valor mensal × quantidade de meses desde o início" />
                    </th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {recorrentes.map((c, i) => (
                    <tr key={c.id} className={`border-b border-border-main/50 hover:bg-surface/50 transition-colors ${i % 2 === 0 ? '' : 'bg-surface/20'}`}>
                      <td className="px-4 py-3 text-text-main font-medium">{c.nome}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-xs bg-surface border border-border-main text-text-muted">
                          {labelCategoriaRecorrente(c.categoria)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PROJETO_COLORS[c.projeto]}`}>
                          {labelProjeto(c.projeto)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-text-muted">{format(new Date(c.data_inicio), 'MM/yyyy')}</td>
                      <td className="px-4 py-3">
                        {c.ativo
                          ? <span className="flex items-center gap-1 text-xs text-success"><CheckCircle2 className="h-3 w-3" /> Ativo</span>
                          : <span className="flex items-center gap-1 text-xs text-text-muted"><XCircle className="h-3 w-3" /> Inativo</span>
                        }
                      </td>
                      <td className="px-4 py-3 text-right text-warning font-medium">{formatCurrency(c.valor_mensal)}</td>
                      <td className="px-4 py-3 text-right text-text-main font-semibold">
                        {formatCurrency(c.valor_mensal * calcMeses(c))}
                        <span className="text-text-muted text-xs ml-1">({calcMeses(c)} meses)</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => abrirEditar(c)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-danger" onClick={() => setDeletando(c.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar custo fixo' : 'Novo custo fixo'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome do serviço</Label>
              <Input placeholder="Ex: Supabase Pro, Internet, Notion..." {...register('nome')} />
              {errors.nome && <p className="text-xs text-danger">{errors.nome.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Valor mensal (R$)</Label>
                <Controller name="valor_mensal" control={control} render={({ field }) => (
                  <CurrencyInput value={field.value} onChange={field.onChange} />
                )} />
                {errors.valor_mensal && <p className="text-xs text-danger">{errors.valor_mensal.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Controller name="categoria" control={control} render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIAS_RECORRENTE.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data de início</Label>
                <Input type="date" {...register('data_inicio')} />
                {errors.data_inicio && <p className="text-xs text-danger">{errors.data_inicio.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Data de fim (opcional)</Label>
                <Input type="date" {...register('data_fim')} />
                <p className="text-xs text-text-muted">Deixe vazio se ainda está ativo</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Projeto</Label>
              <Controller name="projeto" control={control} render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PROJETOS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              )} />
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" {...register('ativo')} className="w-4 h-4 rounded" />
              <span className="text-sm text-text-main">Esse serviço ainda está ativo</span>
            </label>
            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        open={!!deletando}
        onOpenChange={open => !open && setDeletando(null)}
        onConfirm={confirmarExclusao}
        loading={excluir.isPending}
      />
    </div>
  )
}
