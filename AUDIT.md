# Auditoria da edição 1.3.0

## Evolução da Parte 5

A Parte 5 tinha uma central com entrevista, classificação, transferência, contratação, escala e XP. Na Parte 6, uma ação tomada no gabinete cria uma chamada vinculada a um dossiê. O atendimento retorna no mesmo local e com a mesma pessoa. O retorno muda de prioridade, serviço e texto conforme a resposta anterior. A central, o mapa, a agenda e os saves compartilham o mesmo registro.

Os 82 perfis se dividem em 66 ocorrências regulares e 16 perfis de dossiê. Cada gestão percorre duas das quatro variantes de cada dossiê, conforme a escolha e a qualidade do primeiro atendimento. O desfecho é fixado uma vez e usa os retornos confirmados, confiança, integridade e atrasos financeiros. As avaliações periódicas do mandato continuam após a audiência.

## Verificação

- 57 testes de lógica e integração, incluindo as três saídas da audiência, agendamento ao lotar a central, pausa, carga de saves, migração e carreira gerida por cinco anos.
- Chromium em desktop e em dois tamanhos de celular, incluindo acesso por toque, escolha de temporada, primeira ligação, retorno em outro dia e continuidade após recarga.
- HTML portátil exercitado com as solicitações externas bloqueadas e cache PWA exercitado por recarga offline em navegador de teste.
- O detalhamento fica em `TEST_RESULTS.json` e `qa/browser-report.json`.

## Limites

A duração pretendida para lançamento comercial ainda precisa ser medida em sessões de jogo. A suíte usa emulação de celular e o Chromium gerenciado do ambiente restringe a navegação direta para `file://`. O ensaio portátil carrega o mesmo arquivo integral por interceptação local, sem dependências externas. A versão inclui interface e textos das temporadas e da central em dois idiomas. A tradução geral, a dublagem e as builds de loja seguem no plano de produção.
