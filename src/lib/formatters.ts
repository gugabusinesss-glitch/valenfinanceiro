export const PROJETOS = [
  { value: 'valen', label: 'Valen' },
  { value: 'gcs', label: 'GCS' },
  { value: 'trancas', label: 'Tranças' },
  { value: 'pessoal', label: 'Pessoal' },
  { value: 'outro', label: 'Outro' },
] as const

export const CATEGORIAS_DESPESA = [
  { value: 'treinamento', label: 'Treinamento' },
  { value: 'ferramentas', label: 'Ferramentas' },
  { value: 'material_escritorio', label: 'Material de escritório' },
  { value: 'transporte', label: 'Transporte' },
  { value: 'alimentacao', label: 'Alimentação' },
  { value: 'servicos', label: 'Serviços' },
  { value: 'outros', label: 'Outros' },
] as const

export const CATEGORIAS_RECORRENTE = [
  { value: 'cloud', label: 'Cloud' },
  { value: 'internet', label: 'Internet' },
  { value: 'ferramentas', label: 'Ferramentas' },
  { value: 'assinaturas', label: 'Assinaturas' },
  { value: 'outros', label: 'Outros' },
] as const

export const DESTINOS_SAQUE = [
  { value: 'reserva', label: 'Reserva de emergência' },
  { value: 'pessoal', label: 'Retirada pessoal' },
  { value: 'reinvestimento', label: 'Reinvestimento' },
] as const

export function labelProjeto(value: string): string {
  return PROJETOS.find(p => p.value === value)?.label ?? value
}

export function labelCategoriaDespesa(value: string): string {
  return CATEGORIAS_DESPESA.find(c => c.value === value)?.label ?? value
}

export function labelCategoriaRecorrente(value: string): string {
  return CATEGORIAS_RECORRENTE.find(c => c.value === value)?.label ?? value
}

export function labelDestino(value: string): string {
  return DESTINOS_SAQUE.find(d => d.value === value)?.label ?? value
}

export const PROJETO_COLORS: Record<string, string> = {
  valen: 'bg-brand/20 text-brand-hover border border-brand/40',
  gcs: 'bg-purple-900/30 text-purple-300 border border-purple-700/40',
  trancas: 'bg-pink-900/30 text-pink-300 border border-pink-700/40',
  pessoal: 'bg-blue-900/30 text-blue-300 border border-blue-700/40',
  outro: 'bg-gray-800/50 text-gray-300 border border-gray-700/40',
}
