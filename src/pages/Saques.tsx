import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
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
import { useSaques, useCreateSaque, useDeleteSaque } from '../hooks/useSaques'
import { useFinanceCalc } from '../hooks/useFinanceCalc'
import { formatCurrency, formatDate } from '../lib/utils'
import { DESTINOS_SAQUE, labelDestino } from '../lib/formatters'

const schema = z.object({
  data: z.string().min(1, 'Informe a data'),
  valor: z.number().positive('O valor precisa ser maior que zero'),
  destino: z.enum(['reserva', 'pessoal', 'reinvestimento']),
  descricao: z.string().optional(),
})
type FormData = z.infer<typeof schema>

const DESTINO_COLORS: Record<string, string> = {
  reserva: 'bg-warning/10 text-warning border border-warning/30',
  pessoal: 'bg-success/10 text-success border border-success/30',
  reinvestimento: 'bg-brand/10 text-brand-hover border border-brand/30',
}

export function Saques() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deletando, setDeletando] = useState<string | null>(null)

  const { data: saques = [], isLoading } = useSaques()
  const calc = useFinanceCalc()
  const criar = useCreateSaque()
  const excluir = useDeleteSaque()

  const { register, handleSubmit, control, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { data: format(new Date(), 'yyyy-MM-dd'), destino: 'pessoal' },
  })

  function abrirNovo() {
    reset({ data: format(new Date(), 'yyyy-MM-dd'), destino: 'pessoal', valor: 0, descricao: '' })
    setDialogOpen(true)
  }

  const onSubmit = async (data: FormData) => {
    if (data.valor > calc.caixaAtual) {
      toast.error(`Você não tem saldo suficiente. Caixa atual: ${formatCurrency(calc.caixaAtual)}`)
      return
    }
    try {
      await criar.mutateAsync(data)
      toast.success('Saque registrado!')
      setDialogOpen(false)
    } catch {
      toast.error('Não foi possível registrar o saque.')
    }
  }

  const confirmarExclusao = async () => {
    if (!deletando) return
    try {
      await excluir.mutateAsync(deletando)
      toast.success('Saque excluído.')
      setDeletando(null)
    } catch {
      toast.error('Não foi possível excluir.')
    }
  }

  const totalReserva = saques.filter(s => s.destino === 'reserva').reduce((sum, s) => sum + s.valor, 0)
  const totalPessoal = saques.filter(s => s.destino === 'pessoal').reduce((sum, s) => sum + s.valor, 0)
  const totalReinvest = saques.filter(s => s.destino === 'reinvestimento').reduce((sum, s) => sum + s.valor, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-main">Saques</h1>
          <p className="text-text-muted text-sm">Retiradas do caixa do negócio</p>
        </div>
        <Button onClick={abrirNovo} className="gap-2">
          <Plus className="h-4 w-4" /> Registrar saque
        </Button>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-text-muted mb-1">
              Para reserva
              <InfoTooltip text="Dinheiro separado para reserva de emergência" />
            </p>
            <p className="text-xl font-bold text-warning">{formatCurrency(totalReserva)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-text-muted mb-1">
              Retirada pessoal
              <InfoTooltip text="Dinheiro retirado para seu uso pessoal" />
            </p>
            <p className="text-xl font-bold text-success">{formatCurrency(totalPessoal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-text-muted mb-1">
              Reinvestido
              <InfoTooltip text="Dinheiro reinvestido no negócio" />
            </p>
            <p className="text-xl font-bold text-brand-hover">{formatCurrency(totalReinvest)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-text-muted">Carregando...</div>
          ) : saques.length === 0 ? (
            <div className="p-8 text-center text-text-muted">Nenhum saque registrado ainda</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-main">
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Data</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Destino</th>
                    <th className="text-left px-4 py-3 text-text-muted font-medium">Descrição</th>
                    <th className="text-right px-4 py-3 text-text-muted font-medium">Valor</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {saques.map((s, i) => (
                    <tr key={s.id} className={`border-b border-border-main/50 hover:bg-surface/50 transition-colors ${i % 2 === 0 ? '' : 'bg-surface/20'}`}>
                      <td className="px-4 py-3 text-text-muted">{formatDate(s.data)}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${DESTINO_COLORS[s.destino]}`}>
                          {labelDestino(s.destino)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-text-muted max-w-xs truncate">{s.descricao || '—'}</td>
                      <td className="px-4 py-3 text-right font-semibold text-danger">{formatCurrency(s.valor)}</td>
                      <td className="px-4 py-3">
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-danger float-right" onClick={() => setDeletando(s.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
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
            <DialogTitle>Registrar saque</DialogTitle>
          </DialogHeader>
          <div className="p-3 rounded-lg bg-surface border border-border-main mb-2">
            <p className="text-sm text-text-muted">Caixa disponível: <span className={`font-semibold ${calc.caixaAtual >= 0 ? 'text-success' : 'text-danger'}`}>{formatCurrency(calc.caixaAtual)}</span></p>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data do saque</Label>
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
              <Label>Para onde vai esse dinheiro?</Label>
              <Controller name="destino" control={control} render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DESTINOS_SAQUE.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              )} />
            </div>
            <div className="space-y-2">
              <Label>Descrição (opcional)</Label>
              <Input placeholder="Ex: Pagamento pessoal de maio..." {...register('descricao')} />
            </div>
            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Registrando...' : 'Registrar saque'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        open={!!deletando}
        onOpenChange={open => !open && setDeletando(null)}
        onConfirm={confirmarExclusao}
        loading={excluir.isPending}
        description="Esse saque será removido permanentemente."
      />
    </div>
  )
}
