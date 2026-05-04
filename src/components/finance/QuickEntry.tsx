import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { useQueryClient } from '@tanstack/react-query'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { CurrencyInput } from './CurrencyInput'
import { useCreateAporte } from '../../hooks/useAportes'
import { useCreateDespesa } from '../../hooks/useDespesas'
import { useCreateReceita } from '../../hooks/useReceitas'
import { useCreateSaque } from '../../hooks/useSaques'
import { PROJETOS, DESTINOS_SAQUE } from '../../lib/formatters'
import type { CategoriaDespesa, Projeto, DestinoSaque } from '../../types/database'

type Tab = 'aporte' | 'despesa' | 'receita' | 'saque'

const TABS: { id: Tab; emoji: string; label: string }[] = [
  { id: 'aporte', emoji: '💰', label: 'Aporte' },
  { id: 'despesa', emoji: '📉', label: 'Despesa' },
  { id: 'receita', emoji: '📈', label: 'Receita' },
  { id: 'saque', emoji: '💳', label: 'Saque' },
]

const hoje = format(new Date(), 'yyyy-MM-dd')

export function QuickEntry() {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('aporte')
  const qc = useQueryClient()

  function invalidateAll() {
    qc.invalidateQueries({ queryKey: ['finance_calc'] })
    qc.invalidateQueries({ queryKey: ['dashboard_charts'] })
    qc.invalidateQueries({ queryKey: ['relatorio_charts'] })
  }

  function handleSuccess() {
    setOpen(false)
    invalidateAll()
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Lançamento rápido"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-brand hover:bg-brand-hover text-white shadow-xl flex items-center justify-center transition-colors"
      >
        <Plus className="h-6 w-6" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Lançamento Rápido</DialogTitle>
          </DialogHeader>

          <div className="flex gap-1 p-1 bg-border-main rounded-lg mt-2">
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 py-2 px-1 rounded-md text-xs font-medium transition-colors ${
                  tab === t.id
                    ? 'bg-surface text-text-main shadow'
                    : 'text-text-muted hover:text-text-main'
                }`}
              >
                <span className="block text-base leading-none mb-0.5">{t.emoji}</span>
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-1">
            {tab === 'aporte' && <AporteForm onSuccess={handleSuccess} />}
            {tab === 'despesa' && <DespesaForm onSuccess={handleSuccess} />}
            {tab === 'receita' && <ReceitaForm onSuccess={handleSuccess} />}
            {tab === 'saque' && <SaqueForm onSuccess={handleSuccess} />}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

// ---- Aporte ----

const aporteSchema = z.object({
  data: z.string().min(1),
  valor: z.number().positive('Informe o valor'),
  origem: z.string().min(1, 'Informe a origem'),
  projeto: z.enum(['valen', 'gcs', 'trancas', 'pessoal', 'outro']),
})
type AporteData = z.infer<typeof aporteSchema>

function AporteForm({ onSuccess }: { onSuccess: () => void }) {
  const criar = useCreateAporte()
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<AporteData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(aporteSchema) as any,
    defaultValues: { data: hoje, projeto: 'valen', valor: 0, origem: '' },
  })

  const onSubmit = async (data: AporteData) => {
    try {
      await criar.mutateAsync({ ...data, projeto: data.projeto as Projeto, descricao: null })
      toast.success('Aporte registrado!')
      onSuccess()
    } catch {
      toast.error('Erro ao salvar aporte')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Data</Label>
          <Input type="date" {...register('data')} className="mt-1 h-11" />
        </div>
        <div>
          <Label className="text-xs">Projeto</Label>
          <Controller name="projeto" control={control} render={({ field }) => (
            <Select onValueChange={field.onChange} value={field.value}>
              <SelectTrigger className="mt-1 h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PROJETOS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
              </SelectContent>
            </Select>
          )} />
        </div>
      </div>
      <div>
        <Label className="text-xs">Valor</Label>
        <Controller name="valor" control={control} render={({ field }) => (
          <CurrencyInput value={field.value} onChange={field.onChange} className="mt-1 h-11" />
        )} />
        {errors.valor && <p className="text-xs text-danger mt-1">{errors.valor.message}</p>}
      </div>
      <div>
        <Label className="text-xs">Origem (ex: poupança, sócio)</Label>
        <Input {...register('origem')} className="mt-1 h-11" placeholder="De onde veio o dinheiro" />
        {errors.origem && <p className="text-xs text-danger mt-1">{errors.origem.message}</p>}
      </div>
      <Button type="submit" className="w-full h-12 text-base" disabled={isSubmitting}>
        {isSubmitting ? 'Salvando...' : '💰 Registrar Aporte'}
      </Button>
    </form>
  )
}

// ---- Despesa ----

const despesaSchema = z.object({
  data: z.string().min(1),
  valor: z.number().positive('Informe o valor'),
  descricao: z.string().min(1, 'Informe a descrição'),
  categoria: z.enum(['treinamento', 'ferramentas', 'material_escritorio', 'transporte', 'alimentacao', 'servicos', 'outros']),
  projeto: z.enum(['valen', 'gcs', 'trancas', 'pessoal', 'outro']),
})
type DespesaData = z.infer<typeof despesaSchema>

const CAT_SHORTCUTS: { value: CategoriaDespesa; emoji: string; label: string }[] = [
  { value: 'treinamento', emoji: '🎓', label: 'Treinamento' },
  { value: 'ferramentas', emoji: '🔧', label: 'Ferramentas' },
  { value: 'transporte', emoji: '🚗', label: 'Transporte' },
  { value: 'alimentacao', emoji: '🍔', label: 'Alimentação' },
  { value: 'material_escritorio', emoji: '📋', label: 'Escritório' },
  { value: 'servicos', emoji: '🛠️', label: 'Serviços' },
  { value: 'outros', emoji: '📦', label: 'Outros' },
]

function DespesaForm({ onSuccess }: { onSuccess: () => void }) {
  const criar = useCreateDespesa()
  const { register, handleSubmit, control, setValue, watch, formState: { errors, isSubmitting } } = useForm<DespesaData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(despesaSchema) as any,
    defaultValues: { data: hoje, projeto: 'valen', categoria: 'outros', valor: 0, descricao: '' },
  })

  const catAtual = watch('categoria')

  const onSubmit = async (data: DespesaData) => {
    try {
      await criar.mutateAsync({
        ...data,
        projeto: data.projeto as Projeto,
        categoria: data.categoria as CategoriaDespesa,
        reembolsavel: false,
        reembolsado: false,
      })
      toast.success('Despesa registrada!')
      onSuccess()
    } catch {
      toast.error('Erro ao salvar despesa')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div>
        <Label className="text-xs">Categoria</Label>
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {CAT_SHORTCUTS.map(c => (
            <button
              key={c.value}
              type="button"
              onClick={() => setValue('categoria', c.value)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                catAtual === c.value
                  ? 'bg-brand text-white'
                  : 'bg-border-main text-text-muted hover:text-text-main'
              }`}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Data</Label>
          <Input type="date" {...register('data')} className="mt-1 h-11" />
        </div>
        <div>
          <Label className="text-xs">Projeto</Label>
          <Controller name="projeto" control={control} render={({ field }) => (
            <Select onValueChange={field.onChange} value={field.value}>
              <SelectTrigger className="mt-1 h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PROJETOS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
              </SelectContent>
            </Select>
          )} />
        </div>
      </div>
      <div>
        <Label className="text-xs">Valor</Label>
        <Controller name="valor" control={control} render={({ field }) => (
          <CurrencyInput value={field.value} onChange={field.onChange} className="mt-1 h-11" />
        )} />
        {errors.valor && <p className="text-xs text-danger mt-1">{errors.valor.message}</p>}
      </div>
      <div>
        <Label className="text-xs">Descrição</Label>
        <Input {...register('descricao')} className="mt-1 h-11" placeholder="O que foi gasto?" />
        {errors.descricao && <p className="text-xs text-danger mt-1">{errors.descricao.message}</p>}
      </div>
      <Button type="submit" className="w-full h-12 text-base" disabled={isSubmitting}>
        {isSubmitting ? 'Salvando...' : '📉 Registrar Despesa'}
      </Button>
    </form>
  )
}

// ---- Receita ----

const receitaSchema = z.object({
  data: z.string().min(1),
  valor: z.number().positive('Informe o valor'),
  cliente: z.string().min(1, 'Informe o cliente'),
  projeto: z.enum(['valen', 'gcs', 'trancas', 'pessoal', 'outro']),
})
type ReceitaData = z.infer<typeof receitaSchema>

function ReceitaForm({ onSuccess }: { onSuccess: () => void }) {
  const criar = useCreateReceita()
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<ReceitaData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(receitaSchema) as any,
    defaultValues: { data: hoje, projeto: 'valen', valor: 0, cliente: '' },
  })

  const onSubmit = async (data: ReceitaData) => {
    try {
      await criar.mutateAsync({ ...data, projeto: data.projeto as Projeto, descricao: null })
      toast.success('Receita registrada!')
      onSuccess()
    } catch {
      toast.error('Erro ao salvar receita')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Data</Label>
          <Input type="date" {...register('data')} className="mt-1 h-11" />
        </div>
        <div>
          <Label className="text-xs">Projeto</Label>
          <Controller name="projeto" control={control} render={({ field }) => (
            <Select onValueChange={field.onChange} value={field.value}>
              <SelectTrigger className="mt-1 h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PROJETOS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
              </SelectContent>
            </Select>
          )} />
        </div>
      </div>
      <div>
        <Label className="text-xs">Valor</Label>
        <Controller name="valor" control={control} render={({ field }) => (
          <CurrencyInput value={field.value} onChange={field.onChange} className="mt-1 h-11" />
        )} />
        {errors.valor && <p className="text-xs text-danger mt-1">{errors.valor.message}</p>}
      </div>
      <div>
        <Label className="text-xs">Cliente / Origem</Label>
        <Input {...register('cliente')} className="mt-1 h-11" placeholder="Nome do cliente" />
        {errors.cliente && <p className="text-xs text-danger mt-1">{errors.cliente.message}</p>}
      </div>
      <Button type="submit" className="w-full h-12 text-base" disabled={isSubmitting}>
        {isSubmitting ? 'Salvando...' : '📈 Registrar Receita'}
      </Button>
    </form>
  )
}

// ---- Saque ----

const saqueSchema = z.object({
  data: z.string().min(1),
  valor: z.number().positive('Informe o valor'),
  destino: z.enum(['reserva', 'pessoal', 'reinvestimento']),
})
type SaqueData = z.infer<typeof saqueSchema>

function SaqueForm({ onSuccess }: { onSuccess: () => void }) {
  const criar = useCreateSaque()
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm<SaqueData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(saqueSchema) as any,
    defaultValues: { data: hoje, destino: 'pessoal', valor: 0 },
  })

  const onSubmit = async (data: SaqueData) => {
    try {
      await criar.mutateAsync({ ...data, destino: data.destino as DestinoSaque, descricao: null })
      toast.success('Saque registrado!')
      onSuccess()
    } catch {
      toast.error('Erro ao salvar saque')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Data</Label>
          <Input type="date" {...register('data')} className="mt-1 h-11" />
        </div>
        <div>
          <Label className="text-xs">Destino</Label>
          <Controller name="destino" control={control} render={({ field }) => (
            <Select onValueChange={field.onChange} value={field.value}>
              <SelectTrigger className="mt-1 h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DESTINOS_SAQUE.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
              </SelectContent>
            </Select>
          )} />
        </div>
      </div>
      <div>
        <Label className="text-xs">Valor</Label>
        <Controller name="valor" control={control} render={({ field }) => (
          <CurrencyInput value={field.value} onChange={field.onChange} className="mt-1 h-11" />
        )} />
        {errors.valor && <p className="text-xs text-danger mt-1">{errors.valor.message}</p>}
      </div>
      <Button type="submit" className="w-full h-12 text-base" disabled={isSubmitting}>
        {isSubmitting ? 'Salvando...' : '💳 Registrar Saque'}
      </Button>
    </form>
  )
}
