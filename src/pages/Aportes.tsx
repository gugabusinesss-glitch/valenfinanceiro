import { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Badge } from '../components/ui/badge'
import { Card, CardContent } from '../components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { DeleteConfirmDialog } from '../components/finance/DeleteConfirmDialog'
import { CurrencyInput } from '../components/finance/CurrencyInput'
import { useAportes, useCreateAporte, useUpdateAporte, useDeleteAporte } from '../hooks/useAportes'
import { formatCurrency, formatDate } from '../lib/utils'
import { PROJETOS, PROJETO_COLORS, labelProjeto } from '../lib/formatters'
import type { Aporte, Projeto } from '../types/database'

const schema = z.object({
  data: z.string().min(1, 'Informe a data'),
  valor: z.number().positive('O valor precisa ser maior que zero'),
  origem: z.string().min(1, 'Informe a origem do dinheiro'),
  descricao: z.string().optional(),
  projeto: z.enum(['valen', 'gcs', 'trancas', 'pessoal', 'outro']),
})
type FormData = z.infer<typeof schema>

export function Aportes() {
  const [projetoFiltro, setProjetoFiltro] = useState<Projeto | 'todos'>('todos')
  const [busca, setBusca] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editando, setEditando] = useState<Aporte | null>(null)
  const [deletando, setDeletando] = useState<string | null>(null)

  const { data: aportes = [], isLoading } = useAportes(projetoFiltro)
  const criar = useCreateAporte()
  const atualizar = useUpdateAporte()
  const excluir = useDeleteAporte()

  const { register, handleSubmit, control, reset, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { projeto: 'valen', data: format(new Date(), 'yyyy-MM-dd') },
  })

  const aporteFiltrados = aportes.filter(a =>
    busca === '' || a.origem.toLowerCase().includes(busca.toLowerCase()) || (a.descricao ?? '').toLowerCase().includes(busca.toLowerCase())
  )

  function abrirNovo() {
    setEditando(null)
    reset({ projeto: 'valen', data: format(new Date(), 'yyyy-MM-dd'), valor: 0, origem: '', descricao: '' })
    setDialogOpen(true)
  }

  function abrirEditar(a: Aporte) {
    setEditando(a)
    reset({ data: a.data, valor: a.valor, origem: a.origem, descricao: a.descricao ?? '', projeto: a.projeto })
    setDialogOpen(true)
  }

  const onSubmit = async (data: FormData) => {
    try {
      if (editando) {
        await atualizar.mutateAsync({ id: editando.id, ...data })
        toast.success('Aporte atualizado com sucesso!')
      } else {
        await criar.mutateAsync(data)
        toast.success('Aporte registrado com sucesso!')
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
      toast.success('Aporte excluído.')
      setDeletando(null)
    } catch {
      toast.error('Não foi possível excluir. Tente novamente.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Aportes</h1>
          <p className="text-text-muted text-sm">Dinheiro investido no negócio</p>
        </div>
        <Button onClick={abrirNovo} className="gap-2">
          <Plus className="h-4 w-4" /> Adicionar entrada de dinheiro
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Buscar por origem ou descrição..."
          value={busca}
          onChange={e => setBusca(e.target.value)}
          className="sm:max-w-xs"
        />
        <div className="flex flex-wrap gap-2">
          {[{ value: 'todos', label: 'Todos' }, ...PROJETOS].map(p => (
            <button
              key={p.value}
              onClick={() => setProjetoFiltro(p.value as Projeto | 'todos')}
              className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                projetoFiltro === p.value ? 'bg-brand text-white' : 'bg-surface border border-border-main text-text-muted hover:text-text-main'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-text-muted">Carregando...</div>
          ) : aporteFiltrados.length === 0 ? (
            <div className="p-8 text-center text-text-muted">Nenhum aporte encontrado</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-main">
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Data</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Origem</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Projeto</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Descrição</th>
                    <th className="text-right px-4 py-3 text-text-muted font-medium">Valor</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {aporteFiltrados.map((a, i) => (
                    <tr key={a.id} className={`border-b border-border-main/50 hover:bg-surface/50 transition-colors ${i % 2 === 0 ? '' : 'bg-surface/20'}`}>
                      <td className="px-4 py-3 text-text-muted">{formatDate(a.data)}</td>
                      <td className="px-4 py-3 text-text-main font-medium">{a.origem}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PROJETO_COLORS[a.projeto]}`}>
                          {labelProjeto(a.projeto)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-text-muted max-w-xs truncate">{a.descricao || '—'}</td>
                      <td className="px-4 py-3 text-right font-semibold text-success">{formatCurrency(a.valor)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => abrirEditar(a)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-danger" onClick={() => setDeletando(a.id)}>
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

      {/* Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar aporte' : 'Nova entrada de dinheiro'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data</Label>
                <Input type="date" {...register('data')} />
                {errors.data && <p className="text-xs text-danger">{errors.data.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Valor (R$)</Label>
                <Controller name="valor" control={control} render={({ field }) => (
                  <CurrencyInput value={field.value} onChange={field.onChange} />
                )} />
                {errors.valor && <p className="text-xs text-danger">{errors.valor.message}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Origem do dinheiro</Label>
              <Input placeholder="Ex: Economia pessoal, Venda de serviço..." {...register('origem')} />
              {errors.origem && <p className="text-xs text-danger">{errors.origem.message}</p>}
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
            <div className="space-y-2">
              <Label>Descrição (opcional)</Label>
              <Input placeholder="Informação adicional..." {...register('descricao')} />
            </div>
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
        description="Esse aporte será removido permanentemente. Essa ação não pode ser desfeita."
      />
    </div>
  )
}
