import { useState } from 'react'
import { Plus, Pencil, Trash2, CreditCard, CheckCircle2 } from 'lucide-react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { format, differenceInDays, parseISO } from 'date-fns'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog'
import { DeleteConfirmDialog } from '../components/finance/DeleteConfirmDialog'
import { CurrencyInput } from '../components/finance/CurrencyInput'
import { useDividas, useCreateDivida, useUpdateDivida, useDeleteDivida, useRegistrarPagamento, usePagamentosDivida } from '../hooks/useDividas'
import { formatCurrency, formatDate } from '../lib/utils'
import type { Divida } from '../types/database'

const schemaDivida = z.object({
  credor: z.string().min(1, 'Informe o nome de quem você deve'),
  valor_total: z.number().positive('O valor precisa ser maior que zero'),
  data_vencimento: z.string().optional(),
  descricao: z.string().optional(),
})
type FormDivida = z.infer<typeof schemaDivida>

const schemaPagamento = z.object({
  data: z.string().min(1, 'Informe a data do pagamento'),
  valor: z.number().positive('O valor precisa ser maior que zero'),
  observacao: z.string().optional(),
})
type FormPagamento = z.infer<typeof schemaPagamento>

export function Dividas() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [pagamentoDialogOpen, setPagamentoDialogOpen] = useState(false)
  const [editando, setEditando] = useState<Divida | null>(null)
  const [dividaSelecionada, setDividaSelecionada] = useState<Divida | null>(null)
  const [deletando, setDeletando] = useState<string | null>(null)
  const [mostrarQuitadas, setMostrarQuitadas] = useState(false)

  const { data: dividas = [], isLoading } = useDividas()
  const { data: pagamentos = [] } = usePagamentosDivida(dividaSelecionada?.id)
  const criar = useCreateDivida()
  const atualizar = useUpdateDivida()
  const excluir = useDeleteDivida()
  const registrarPagamento = useRegistrarPagamento()

  const formDivida = useForm<FormDivida>({
    resolver: zodResolver(schemaDivida),
    defaultValues: { credor: '', descricao: '', data_vencimento: '' },
  })

  const formPagamento = useForm<FormPagamento>({
    resolver: zodResolver(schemaPagamento),
    defaultValues: { data: format(new Date(), 'yyyy-MM-dd'), valor: 0 },
  })

  const filtradas = dividas.filter(d => mostrarQuitadas ? true : !d.quitada)

  function abrirNova() {
    setEditando(null)
    formDivida.reset({ credor: '', descricao: '', data_vencimento: '', valor_total: 0 })
    setDialogOpen(true)
  }

  function abrirEditar(d: Divida) {
    setEditando(d)
    formDivida.reset({ credor: d.credor, valor_total: d.valor_total, data_vencimento: d.data_vencimento ?? '', descricao: d.descricao ?? '' })
    setDialogOpen(true)
  }

  function abrirPagamento(d: Divida) {
    setDividaSelecionada(d)
    formPagamento.reset({ data: format(new Date(), 'yyyy-MM-dd'), valor: 0, observacao: '' })
    setPagamentoDialogOpen(true)
  }

  const onSubmitDivida = async (data: FormDivida) => {
    const payload = { ...data, data_vencimento: data.data_vencimento || null, valor_pago: editando?.valor_pago ?? 0 }
    try {
      if (editando) {
        await atualizar.mutateAsync({ id: editando.id, ...payload })
        toast.success('Dívida atualizada!')
      } else {
        await criar.mutateAsync(payload)
        toast.success('Dívida registrada!')
      }
      setDialogOpen(false)
    } catch {
      toast.error('Não foi possível salvar.')
    }
  }

  const onSubmitPagamento = async (data: FormPagamento) => {
    if (!dividaSelecionada) return
    const restante = dividaSelecionada.valor_total - dividaSelecionada.valor_pago
    if (data.valor > restante) {
      toast.error(`O valor não pode ser maior que o restante da dívida (${formatCurrency(restante)})`)
      return
    }
    try {
      await registrarPagamento.mutateAsync({ divida_id: dividaSelecionada.id, ...data })
      toast.success('Pagamento registrado!')
      setPagamentoDialogOpen(false)
    } catch {
      toast.error('Não foi possível registrar o pagamento.')
    }
  }

  const confirmarExclusao = async () => {
    if (!deletando) return
    try {
      await excluir.mutateAsync(deletando)
      toast.success('Dívida excluída.')
      setDeletando(null)
    } catch {
      toast.error('Não foi possível excluir.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Dívidas</h1>
          <p className="text-text-muted text-sm">Compromissos financeiros a pagar</p>
        </div>
        <Button onClick={abrirNova} className="gap-2">
          <Plus className="h-4 w-4" /> Registrar dívida
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 cursor-pointer text-sm text-text-muted">
          <input type="checkbox" checked={mostrarQuitadas} onChange={e => setMostrarQuitadas(e.target.checked)} className="w-4 h-4 rounded" />
          Mostrar dívidas já quitadas
        </label>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-text-muted">Carregando...</div>
          ) : filtradas.length === 0 ? (
            <div className="p-8 text-center text-text-muted">
              {mostrarQuitadas ? 'Nenhuma dívida encontrada' : 'Nenhuma dívida em aberto. Ótimo!'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-main">
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Credor</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Descrição</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Vencimento</th>
                    <th className="text-right px-4 py-3 text-text-muted font-medium">Total</th>
                    <th className="text-right px-4 py-3 text-text-muted font-medium">Pago</th>
                    <th className="text-right px-4 py-3 text-text-muted font-medium">Restante</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Situação</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtradas.map((d, i) => {
                    const restante = d.valor_total - d.valor_pago
                    const diasParaVencer = d.data_vencimento ? differenceInDays(parseISO(d.data_vencimento), new Date()) : null
                    return (
                      <tr key={d.id} className={`border-b border-border-main/50 hover:bg-surface/50 transition-colors ${i % 2 === 0 ? '' : 'bg-surface/20'}`}>
                        <td className="px-4 py-3 text-text-main font-medium">{d.credor}</td>
                        <td className="px-4 py-3 text-text-muted max-w-xs truncate">{d.descricao || '—'}</td>
                        <td className="px-4 py-3">
                          {d.data_vencimento ? (
                            <span className={`text-xs ${diasParaVencer !== null && diasParaVencer <= 7 && !d.quitada ? 'text-danger font-semibold' : 'text-text-muted'}`}>
                              {formatDate(d.data_vencimento)}
                              {diasParaVencer !== null && !d.quitada && diasParaVencer <= 7 && (
                                <span className="ml-1">({diasParaVencer}d)</span>
                              )}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-text-main">{formatCurrency(d.valor_total)}</td>
                        <td className="px-4 py-3 text-right text-success">{formatCurrency(d.valor_pago)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-danger">{formatCurrency(restante)}</td>
                        <td className="px-4 py-3">
                          {d.quitada
                            ? <span className="flex items-center gap-1 text-xs text-success"><CheckCircle2 className="h-3 w-3" /> Quitada</span>
                            : (
                              <div className="w-24 h-2 rounded-full bg-border-main overflow-hidden">
                                <div className="h-full rounded-full bg-success" style={{ width: `${(d.valor_pago / d.valor_total) * 100}%` }} />
                              </div>
                            )
                          }
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 justify-end">
                            {!d.quitada && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-success" onClick={() => abrirPagamento(d)} title="Registrar pagamento">
                                <CreditCard className="h-3.5 w-3.5" />
                              </Button>
                            )}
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

      {/* Modal dívida */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar dívida' : 'Registrar dívida'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={formDivida.handleSubmit(onSubmitDivida)} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome do credor</Label>
              <Input placeholder="Ex: Ospina, Banco XYZ, João..." {...formDivida.register('credor')} />
              {formDivida.formState.errors.credor && <p className="text-xs text-danger">{formDivida.formState.errors.credor.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Valor total da dívida (R$)</Label>
                <Controller name="valor_total" control={formDivida.control} render={({ field }) => (
                  <CurrencyInput value={field.value} onChange={field.onChange} />
                )} />
                {formDivida.formState.errors.valor_total && <p className="text-xs text-danger">{formDivida.formState.errors.valor_total.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Data de vencimento (opcional)</Label>
                <Input type="date" {...formDivida.register('data_vencimento')} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Descrição (opcional)</Label>
              <Input placeholder="Ex: Empréstimo para compra de equipamento..." {...formDivida.register('descricao')} />
            </div>
            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={formDivida.formState.isSubmitting}>{formDivida.formState.isSubmitting ? 'Salvando...' : 'Salvar'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal pagamento */}
      <Dialog open={pagamentoDialogOpen} onOpenChange={setPagamentoDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar pagamento</DialogTitle>
          </DialogHeader>
          {dividaSelecionada && (
            <div className="p-3 rounded-lg bg-surface border border-border-main mb-2">
              <p className="text-sm text-text-muted">Dívida com: <span className="text-text-main font-medium">{dividaSelecionada.credor}</span></p>
              <p className="text-sm text-text-muted">Restante: <span className="text-danger font-semibold">{formatCurrency(dividaSelecionada.valor_total - dividaSelecionada.valor_pago)}</span></p>
            </div>
          )}
          <form onSubmit={formPagamento.handleSubmit(onSubmitPagamento)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data do pagamento</Label>
                <Input type="date" {...formPagamento.register('data')} />
                {formPagamento.formState.errors.data && <p className="text-xs text-danger">{formPagamento.formState.errors.data.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Valor pago (R$)</Label>
                <Controller name="valor" control={formPagamento.control} render={({ field }) => (
                  <CurrencyInput value={field.value} onChange={field.onChange} />
                )} />
                {formPagamento.formState.errors.valor && <p className="text-xs text-danger">{formPagamento.formState.errors.valor.message}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Observação (opcional)</Label>
              <Input placeholder="Ex: Transferência PIX..." {...formPagamento.register('observacao')} />
            </div>
            {pagamentos.length > 0 && (
              <div>
                <p className="text-xs text-text-muted font-medium mb-2">Pagamentos anteriores</p>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {pagamentos.map(p => (
                    <div key={p.id} className="flex justify-between text-xs">
                      <span className="text-text-muted">{formatDate(p.data)}</span>
                      <span className="text-success">{formatCurrency(p.valor)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setPagamentoDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={formPagamento.formState.isSubmitting}>{formPagamento.formState.isSubmitting ? 'Registrando...' : 'Registrar pagamento'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        open={!!deletando}
        onOpenChange={open => !open && setDeletando(null)}
        onConfirm={confirmarExclusao}
        loading={excluir.isPending}
        description="Essa dívida e todos os seus pagamentos serão removidos permanentemente."
      />
    </div>
  )
}
