import { useState } from 'react'
import { Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react'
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
import { useDespesas, useCreateDespesa, useUpdateDespesa, useDeleteDespesa } from '../hooks/useDespesas'
import { formatCurrency, formatDate } from '../lib/utils'
import { PROJETOS, CATEGORIAS_DESPESA, PROJETO_COLORS, labelProjeto, labelCategoriaDespesa } from '../lib/formatters'
import type { Despesa, Projeto } from '../types/database'

const schema = z.object({
  data: z.string().min(1, 'Informe a data'),
  valor: z.number().positive('O valor precisa ser maior que zero'),
  descricao: z.string().min(1, 'Informe uma descrição'),
  categoria: z.enum(['treinamento', 'ferramentas', 'material_escritorio', 'transporte', 'alimentacao', 'servicos', 'outros']),
  projeto: z.enum(['valen', 'gcs', 'trancas', 'pessoal', 'outro']),
  reembolsavel: z.boolean(),
  reembolsado: z.boolean(),
})
type FormData = z.infer<typeof schema>

export function Despesas() {
  const [projetoFiltro, setProjetoFiltro] = useState<Projeto | 'todos'>('todos')
  const [busca, setBusca] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editando, setEditando] = useState<Despesa | null>(null)
  const [deletando, setDeletando] = useState<string | null>(null)

  const { data: despesas = [], isLoading } = useDespesas(projetoFiltro)
  const criar = useCreateDespesa()
  const atualizar = useUpdateDespesa()
  const excluir = useDeleteDespesa()

  const { register, handleSubmit, control, reset, watch, formState: { errors, isSubmitting } } = useForm<FormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      projeto: 'valen',
      data: format(new Date(), 'yyyy-MM-dd'),
      categoria: 'ferramentas',
      reembolsavel: false,
      reembolsado: false,
    },
  })

  const reembolsavel = watch('reembolsavel')

  const filtradas = despesas.filter(d =>
    busca === '' || d.descricao.toLowerCase().includes(busca.toLowerCase())
  )

  function abrirNovo() {
    setEditando(null)
    reset({ projeto: 'valen', data: format(new Date(), 'yyyy-MM-dd'), categoria: 'ferramentas', reembolsavel: false, reembolsado: false, valor: 0, descricao: '' })
    setDialogOpen(true)
  }

  function abrirEditar(d: Despesa) {
    setEditando(d)
    reset({ data: d.data, valor: d.valor, descricao: d.descricao, categoria: d.categoria, projeto: d.projeto, reembolsavel: d.reembolsavel, reembolsado: d.reembolsado })
    setDialogOpen(true)
  }

  const onSubmit = async (data: FormData) => {
    try {
      if (editando) {
        await atualizar.mutateAsync({ id: editando.id, ...data })
        toast.success('Despesa atualizada!')
      } else {
        await criar.mutateAsync(data)
        toast.success('Despesa registrada!')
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
      toast.success('Despesa excluída.')
      setDeletando(null)
    } catch {
      toast.error('Não foi possível excluir.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Despesas</h1>
          <p className="text-text-muted text-sm">Gastos únicos do negócio</p>
        </div>
        <Button onClick={abrirNovo} className="gap-2">
          <Plus className="h-4 w-4" /> Adicionar despesa
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Input placeholder="Buscar por descrição..." value={busca} onChange={e => setBusca(e.target.value)} className="sm:max-w-xs" />
        <div className="flex flex-wrap gap-2">
          {[{ value: 'todos', label: 'Todos' }, ...PROJETOS].map(p => (
            <button key={p.value} onClick={() => setProjetoFiltro(p.value as Projeto | 'todos')}
              className={`px-3 py-1.5 rounded-full text-sm transition-colors ${projetoFiltro === p.value ? 'bg-brand text-white' : 'bg-surface border border-border-main text-text-muted hover:text-text-main'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-text-muted">Carregando...</div>
          ) : filtradas.length === 0 ? (
            <div className="p-8 text-center text-text-muted">Nenhuma despesa encontrada</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-main">
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Data</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Descrição</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Categoria</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Projeto</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Reembolso</th>
                    <th className="text-right px-4 py-3 text-text-muted font-medium">Valor</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtradas.map((d, i) => {
                    const contaComoGasto = !d.reembolsavel || !d.reembolsado
                    return (
                      <tr key={d.id} className={`border-b border-border-main/50 hover:bg-surface/50 transition-colors ${i % 2 === 0 ? '' : 'bg-surface/20'}`}>
                        <td className="px-4 py-3 text-text-muted">{formatDate(d.data)}</td>
                        <td className="px-4 py-3 text-text-main font-medium">{d.descricao}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-xs bg-surface border border-border-main text-text-muted">
                            {labelCategoriaDespesa(d.categoria)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PROJETO_COLORS[d.projeto]}`}>
                            {labelProjeto(d.projeto)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {d.reembolsavel
                            ? d.reembolsado
                              ? <span className="flex items-center gap-1 text-xs text-success"><CheckCircle2 className="h-3 w-3" /> Reembolsado</span>
                              : <span className="text-xs text-warning">Pendente</span>
                            : <span className="text-xs text-text-muted">—</span>
                          }
                        </td>
                        <td className={`px-4 py-3 text-right font-semibold ${contaComoGasto ? 'text-danger' : 'text-text-muted line-through'}`}>
                          {formatCurrency(d.valor)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 justify-end">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => abrirEditar(d)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-danger" onClick={() => setDeletando(d.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar despesa' : 'Nova despesa'}</DialogTitle>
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
              <Label>Descrição do gasto</Label>
              <Input placeholder="Ex: Compra de headset, Curso de edição..." {...register('descricao')} />
              {errors.descricao && <p className="text-xs text-danger">{errors.descricao.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Controller name="categoria" control={control} render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIAS_DESPESA.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )} />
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
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-surface border border-border-main">
              <div className="flex flex-col gap-3 flex-1">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" {...register('reembolsavel')} className="w-4 h-4 rounded" />
                  <div>
                    <span className="text-sm text-text-main">Esse gasto será reembolsado?</span>
                    <InfoTooltip text="Marque se o caixa vai te devolver esse valor. Enquanto não for reembolsado, o gasto ainda conta no total." />
                    <p className="text-xs text-text-muted">Paguei do bolso e vou receber de volta</p>
                  </div>
                </label>
                {reembolsavel && (
                  <label className="flex items-center gap-3 cursor-pointer ml-6">
                    <input type="checkbox" {...register('reembolsado')} className="w-4 h-4 rounded" />
                    <div>
                      <span className="text-sm text-text-main">Já foi reembolsado?</span>
                      <p className="text-xs text-text-muted">Ao marcar, sai do total de despesas</p>
                    </div>
                  </label>
                )}
              </div>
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
      />
    </div>
  )
}
