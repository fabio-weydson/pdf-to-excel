# Relatório de uso do conversor de extratos (jan–set 2026)

Gerado em 30/11/2026, antes da ativação da limpeza automática do bucket `bank-statements`.

## Como os dados foram obtidos

- Cada arquivo do bucket foi baixado e aberto **apenas em memória**, por um script temporário que já foi removido.
- O script registrou só contagens: tipo de documento, banco identificado pelo texto, número de páginas, quantidade de lançamentos que o conversor encontraria e data e hora do envio.
- Nenhum texto, nome, CPF, valor ou descrição de lançamento foi impresso, salvo ou copiado.
- Logo depois, todos os arquivos com mais de 1 hora foram apagados pela limpeza automática.
- Ficaram de fora os 10 PDFs fictícios enviados nos testes de 30/11/2026.

## Visão geral

| Item | Quantidade |
|---|---|
| PDFs originais guardados (`uploads/`) | 67 |
| Lidos com sucesso | 45 |
| Protegidos por senha (não puderam ser abertos) | 18 |
| Ilegíveis ou corrompidos | 4 |
| Arquivos convertidos que ainda estavam guardados | 11 (10 XLSX, 1 CSV) |

**Atenção:** os 67 arquivos são **tentativas de envio**, não documentos nem usuários únicos. O backend antigo gravava o PDF antes de pedir a senha. Por isso, um PDF protegido enviado primeiro sem senha e depois com a senha correta aparece duas vezes. Os 18 PDFs com senha são, em boa parte, essas primeiras tentativas.

## Tipo de documento (45 lidos)

| Tipo | Quantidade | % |
|---|---|---|
| Fatura de cartão de crédito | 22 | 49% |
| Extrato bancário | 14 | 31% |
| Outro documento (não é extrato nem fatura) | 9 | 20% |

## Banco identificado (45 lidos)

| Banco | Fatura | Extrato | Outro | Total |
|---|---|---|---|---|
| Itaú | 0 | 7 | 1 | 8 |
| Bradesco | 5 | 2 | 0 | 7 |
| Santander | 5 | 0 | 0 | 5 |
| Caixa | 1 | 0 | 0 | 1 |
| Inter | 1 | 0 | 0 | 1 |
| PicPay | 1 | 0 | 0 | 1 |
| BTG | 0 | 1 | 0 | 1 |
| Mercado Pago | 0 | 1 | 0 | 1 |
| Não identificado | 9 | 3 | 8 | 20 |

Nenhum documento do Nubank nem do Banco do Brasil apareceu, embora o site tenha páginas dedicadas a esses dois bancos.

## Tamanho dos documentos e resultado da conversão (45 lidos)

| Páginas | Quantidade |
|---|---|
| 1 | 1 |
| 2–3 | 6 |
| 4–10 | 17 |
| 11 ou mais | 21 |

| Lançamentos encontrados pelo conversor | Quantidade |
|---|---|
| 0 (a conversão falha) | 7 |
| 1–20 | 1 |
| 21–100 | 6 |
| Mais de 100 | 31 |

- **38 de 45 (84%)** documentos legíveis teriam gerado um arquivo.
- **7 (16%)** voltariam com "nenhuma transação encontrada".
- A contagem de lançamentos é aproximada: o parser conta qualquer linha com data e valor, então números acima de 100 podem incluir linhas de saldo e subtotais.

Tamanho dos arquivos: mediana de 196 KB, máximo de 6,7 MB.

## Quando o app é usado (67 envios, horário de Brasília)

| Mês | Envios |
|---|---|
| 2026-01 | 1 |
| 2026-02 | 3 |
| 2026-03 | 12 |
| 2026-04 | 23 |
| 2026-05 | 20 |
| 2026-06 | 3 |
| 2026-07 | 2 |
| 2026-08 | 2 |
| 2026-09 | 1 |
| 2026-10 e 2026-11 | 0 |

| Dia da semana | Envios |
|---|---|
| Segunda | 19 |
| Terça | 8 |
| Quarta | 21 |
| Quinta | 3 |
| Sexta | 8 |
| Sábado | 6 |
| Domingo | 2 |

**Horário:** 64 dos 67 envios aconteceram entre 8h e 17h. O pico é às 12h, com 14 envios.

## O que os números sugerem

1. **O uso principal é fatura de cartão**, não extrato bancário: 49% contra 31%. A home e a divulgação deveriam começar pela fatura.
2. **O perfil parece profissional.** Quase todo o uso acontece em dias úteis, no horário comercial, com documentos longos (38 de 45 têm 4 páginas ou mais). Isso combina com contadores, escritórios e pequenas empresas, mais do que com uso pessoal no fim de semana.
3. **PDF com senha é parte central do fluxo.** Muitas tentativas envolvem PDF protegido. Vale manter a mensagem de senha bem clara e com uma dica de onde encontrar a senha.
4. **As páginas de banco devem seguir o uso real.** Itaú, Bradesco e Santander aparecem nos dados, e Nubank e Banco do Brasil não. Uma página de **fatura Santander** e de **fatura Bradesco** tem mais evidência a favor do que a de Nubank.
5. **Cerca de 16% dos documentos legíveis não convertem.** Os 9 documentos "Outro" e os 20 sem banco identificado indicam formatos que o parser ainda não cobre. Daqui em diante, como os arquivos não são mais guardados, esse acompanhamento precisa vir de métricas anônimas (por exemplo, "conversão com 0 lançamentos"), não de cópias.
6. **O uso caiu a quase zero depois de maio.** Março a maio concentram 55 dos 67 envios.
   - **Causa:** o Supabase pausava o projeto por inatividade, e o conversor parava de funcionar.
   - **Correção:** já foi feita, com um cron que consulta o banco periodicamente para mantê-lo ativo.
   - **Observação:** a queda não indica perda de interesse. Vale acompanhar se o uso volta com o serviço estável.

## Limitações

- O banco foi identificado por palavras-chave no texto (primeiro no cabeçalho, depois no documento inteiro), então pode errar quando um banco é citado em um lançamento.
- "Fatura" e "extrato" foram separados por palavras-chave ("fatura", "cartão de crédito", "saldo anterior", "conta corrente").
- Os 18 PDFs protegidos por senha não puderam ser classificados.
- A amostra é pequena (67 envios em 9 meses) e não identifica usuários.
