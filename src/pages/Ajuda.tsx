import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { TrendingUp, TrendingDown, RefreshCw, DollarSign, CreditCard, Wallet, BarChart3 } from 'lucide-react'

const SECOES = [
  {
    icon: TrendingUp,
    titulo: 'Aportes — O que são?',
    cor: 'text-brand-hover',
    texto: `Um aporte é o dinheiro que você coloca no negócio para ele funcionar. É como um investimento inicial ou um reforço de caixa. Por exemplo: você tirou R$ 2.000 das suas economias para pagar a internet e as ferramentas do negócio por alguns meses. Esse valor entra como aporte.

Ele NÃO é lucro. É capital investido. O negócio vai te "devolver" esse dinheiro — e mais — quando começar a faturar.`,
  },
  {
    icon: TrendingDown,
    titulo: 'Despesas — O que são?',
    cor: 'text-danger',
    texto: `Despesas são os gastos únicos do negócio que você faz para operar. Exemplos: compra de headset, curso de edição, transporte para reunião com cliente.

Se você pagou do bolso e o negócio vai te reembolsar depois, marque como "reembolsável". Enquanto não for reembolsado, conta como despesa. Assim que marcar como reembolsado, sai do total.`,
  },
  {
    icon: RefreshCw,
    titulo: 'Custos Fixos — O que são?',
    cor: 'text-warning',
    texto: `Custos fixos são os serviços que você paga todo mês, como: internet, Supabase, Notion, ferramentas de design. Eles são registrados uma vez e o sistema calcula automaticamente o total acumulado desde que começaram.

Por exemplo: se você paga R$ 100/mês de internet desde janeiro e hoje é março, o total acumulado é R$ 300.`,
  },
  {
    icon: DollarSign,
    titulo: 'Receitas — O que são?',
    cor: 'text-success',
    texto: `Receitas são os pagamentos que entram de clientes. Quando um cliente paga pelo serviço, você registra aqui. É diferente de aporte — receita é o retorno do trabalho.

Quanto mais receita, mais próximo de cobrir seus custos e ter lucro.`,
  },
  {
    icon: BarChart3,
    titulo: 'Como o Lucro é calculado?',
    cor: 'text-text-main',
    texto: `O modelo é simples e seguimos ele à risca:

1. Lucro Bruto = Receitas − Despesas diretas
2. Lucro Líquido = Lucro Bruto − Manutenção (custos fixos acumulados)
3. Reserva sugerida = Lucro Líquido × 20%
4. Disponível para retirar = Lucro Líquido × 80%

Isso significa que para cada R$ 100 de lucro real, a sugestão é guardar R$ 20 como segurança e R$ 80 podem ser retirados.`,
  },
  {
    icon: CreditCard,
    titulo: 'Dívidas — Como funcionam?',
    cor: 'text-danger',
    texto: `Dívidas são compromissos financeiros que o negócio tem a pagar. Exemplo: você pediu R$ 1.500 emprestado ao Ospina para comprar equipamento.

Quando você registrar um pagamento parcial (ex: R$ 500), o sistema desconta automaticamente do total. Ao atingir o valor total pago, a dívida é marcada como quitada sozinha.`,
  },
  {
    icon: Wallet,
    titulo: 'Saques — O que são?',
    cor: 'text-text-main',
    texto: `Saques são quando você efetivamente tira dinheiro do caixa do negócio. Existem três tipos:

• Reserva: dinheiro que você separa para emergências
• Retirada pessoal: dinheiro para seu uso pessoal
• Reinvestimento: dinheiro que você usa para investir no negócio de outra forma

O saque é deduzido do Caixa Atual.`,
  },
  {
    icon: BarChart3,
    titulo: 'O que é o Caixa Atual?',
    cor: 'text-success',
    texto: `O Caixa Atual é o dinheiro real disponível agora. É calculado assim:

Caixa = Aportes + Receitas − Despesas − Manutenção acumulada − Saques

Se o caixa estiver negativo, significa que você gastou mais do que entrou — é hora de aportar mais ou acelerar as receitas.`,
  },
]

export function Ajuda() {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-text-main">Ajuda</h1>
        <p className="text-text-muted text-sm">Entenda como funciona cada parte do sistema</p>
      </div>

      <Card className="border-brand/30 bg-brand/5">
        <CardContent className="pt-5">
          <p className="text-text-main text-sm leading-relaxed">
            <strong>Esse sistema foi feito para ser simples.</strong> Você registra o que entra e o que sai, e o sistema calcula automaticamente quanto você lucrou, quanto pode retirar e quanto deve guardar. Qualquer dúvida, olhe nessa página — tudo está explicado aqui com calma.
          </p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {SECOES.map(({ icon: Icon, titulo, cor, texto }) => (
          <Card key={titulo}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Icon className={`h-5 w-5 ${cor}`} />
                {titulo}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-text-muted leading-relaxed space-y-2">
                {texto.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="pt-5">
          <p className="text-sm text-text-muted">
            <strong className="text-text-main">Precisa de ajuda?</strong> Entre em contato com o Guga. Ele vai conseguir explicar qualquer dúvida técnica ou de como usar o sistema.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
