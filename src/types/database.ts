export type Projeto = 'valen' | 'gcs' | 'trancas' | 'pessoal' | 'outro'

export type CategoriaDespesa =
  | 'treinamento'
  | 'ferramentas'
  | 'material_escritorio'
  | 'transporte'
  | 'alimentacao'
  | 'servicos'
  | 'outros'

export type CategoriaRecorrente =
  | 'cloud'
  | 'internet'
  | 'ferramentas'
  | 'assinaturas'
  | 'outros'

export type DestinoSaque = 'reserva' | 'pessoal' | 'reinvestimento'

export interface Aporte {
  id: string
  data: string
  valor: number
  origem: string
  descricao?: string | null
  projeto: Projeto
  created_at: string
  updated_at: string
}

export interface Despesa {
  id: string
  data: string
  valor: number
  categoria: CategoriaDespesa
  descricao: string
  projeto: Projeto
  reembolsavel: boolean
  reembolsado: boolean
  created_at: string
  updated_at: string
}

export interface CustoRecorrente {
  id: string
  nome: string
  valor_mensal: number
  categoria: CategoriaRecorrente
  data_inicio: string
  data_fim?: string | null
  ativo: boolean
  projeto: Projeto
  created_at: string
  updated_at: string
}

export interface Receita {
  id: string
  data: string
  valor: number
  cliente: string
  descricao?: string | null
  projeto: Projeto
  created_at: string
  updated_at: string
}

export interface Divida {
  id: string
  credor: string
  valor_total: number
  valor_pago: number
  data_vencimento?: string | null
  descricao?: string | null
  quitada: boolean
  created_at: string
  updated_at: string
}

export interface PagamentoDivida {
  id: string
  divida_id: string
  data: string
  valor: number
  observacao?: string | null
  created_at: string
}

export interface Saque {
  id: string
  data: string
  valor: number
  destino: DestinoSaque
  descricao?: string | null
  created_at: string
}

export interface Database {
  public: {
    Tables: {
      aportes: { Row: Aporte; Insert: Omit<Aporte, 'id' | 'created_at' | 'updated_at'>; Update: Partial<Omit<Aporte, 'id' | 'created_at' | 'updated_at'>> }
      despesas: { Row: Despesa; Insert: Omit<Despesa, 'id' | 'created_at' | 'updated_at'>; Update: Partial<Omit<Despesa, 'id' | 'created_at' | 'updated_at'>> }
      custos_recorrentes: { Row: CustoRecorrente; Insert: Omit<CustoRecorrente, 'id' | 'created_at' | 'updated_at'>; Update: Partial<Omit<CustoRecorrente, 'id' | 'created_at' | 'updated_at'>> }
      receitas: { Row: Receita; Insert: Omit<Receita, 'id' | 'created_at' | 'updated_at'>; Update: Partial<Omit<Receita, 'id' | 'created_at' | 'updated_at'>> }
      dividas: { Row: Divida; Insert: Omit<Divida, 'id' | 'created_at' | 'updated_at' | 'quitada'>; Update: Partial<Omit<Divida, 'id' | 'created_at' | 'updated_at' | 'quitada'>> }
      pagamentos_dividas: { Row: PagamentoDivida; Insert: Omit<PagamentoDivida, 'id' | 'created_at'>; Update: Partial<Omit<PagamentoDivida, 'id' | 'created_at'>> }
      saques: { Row: Saque; Insert: Omit<Saque, 'id' | 'created_at'>; Update: Partial<Omit<Saque, 'id' | 'created_at'>> }
    }
  }
}
