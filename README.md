# COMISSÁRIO — CIDADE EM COLAPSO

Parte 6 · v1.3.0 · Vale Games

Raymond Jackson recebe uma ligação às 02:17. Às 08:00, assume em caráter emergencial o comando de uma Nova York ficcional. Cabe a você decidir como atender a população, quem cobre cada turno e o que a instituição fará com a confiança que conquistar.

## Jogar

**No PC**, extraia o ZIP e abra **JOGAR.html** em um navegador atualizado. O arquivo inclui código e imagens, sem instalação ou dependências externas.

**No celular**, abra a versão web. A central destaca a chamada aberta e empilha os controles de entrevista, fila e escala. A barra inferior pode ser rolada na horizontal. No mapa, **Mover mapa** habilita arraste e pinça e **Rolar página** devolve o gesto à página.

**Para servir localmente**, abra um terminal nesta pasta e rode `python -m http.server 4173`. Acesse `http://localhost:4173`. Essa edição usa `index.html` e os arquivos de `src/`, `assets/` e `styles.css`. Em um ambiente HTTPS, o jogo pode funcionar como PWA nos navegadores compatíveis.

## Primeiro plantão

1. Comece a campanha e negocie as condições da posse na ligação do prefeito.
2. No gabinete, aguarde o primeiro aviso. As chefias usam uma linha institucional separada da central dos moradores.
3. Na **Central de atendimento**, atenda pessoalmente ou delegue a entrevista a um operador disponível. Confirme local, risco e ponto de acesso. Cada pergunta consome dois minutos simulados.
4. Escolha a prioridade e o serviço responsável. Acompanhe a patrulha no mapa ou confirme o retorno do serviço parceiro. Um encaminhamento inadequado pode voltar à fila.
5. Em **Efetivo e turnos**, contrate e treine atendentes. Na central, distribua as escalas A, B e C. Use **Passar turno** para avançar até a troca de plantão ou até um aviso que exija atenção.
6. Use o relatório para revisar seu atendimento. A nota considera as informações registradas, o serviço escolhido, a prioridade e o tempo de resposta. XP de serviço desbloqueia candidaturas. A carreira continua com inspeções, crises e avaliações mensais.

O tempo fica sob seu controle. Alertas importantes podem pausar o relógio. Você também pode usar tempo contínuo em 1×, 3× ou 6×. Fechar a página pausa a gestão.

No PC, use mouse, teclado ou um controle reconhecido pelo navegador com mapeamento padrão. O direcional e o analógico esquerdo movem o foco. **A** confirma ou abre a seleção de um campo e **B** volta. Os atalhos de teclado existentes incluem Esc, Espaço e 1–3. A central, as temporadas e os 82 perfis de chamadas têm português e inglês. Use **English** em uma dessas duas telas para alternar.

## Temporadas da carreira

No gabinete ou na barra de navegação, abra **Temporadas**. A primeira decisão fica disponível na posse. As demais pautas se abrem a partir dos dias 12, 30 e 60 do mandato, após o retorno do dossiê anterior.

1. **A porta do hospital** começa com uma entrada de ambulâncias que mudou entre plantões.
2. **De quem é o inventário?** põe o comissário entre uma revisão externa e a conferência da equipe municipal.
3. **O turno entre duas margens** define quem cobre as lacunas de horário no terminal. A escolha altera a duração dos encaminhamentos ou a fadiga ao delegar.
4. **A cadeira do comissário** confronta as decisões com o atendimento entregue. O conselho registra um de três desfechos e a carreira segue.

Cada dossiê libera uma chamada vinculada à decisão. Um atendimento confirmado agenda uma conferência dois dias depois. Uma resposta insuficiente traz o mesmo interlocutor de volta oito horas depois, com outro problema. O dossiê permanece agendado quando as duas vagas de atendimento estão ocupadas. O relatório da audiência usa a qualidade dos retornos, a confiança, a integridade e a situação financeira.

O catálogo tem 66 perfis regulares e 16 perfis vinculados a dossiês, contando as ramificações. Os perfis regulares se ampliam com os dias de mandato.

## Carreira e salvamento

A campanha tem sete marcos institucionais, o Arquivo Ponte, crises em etapas e escolhas de gestão. A central acrescenta três decisões que atuam sobre treinamento, cobertura, transparência e cooperação com serviços da cidade. As avaliações mensais consideram resultados, confiança, integridade e finanças. O mandato pode continuar por anos.

Existem três arquivos manuais, salvamento automático e recuperação pré-demissão. Entrevistas, turnos, XP, escala, equipamentos, dossiês e datas de retorno permanecem no save. A v1.3.0 migra os saves anteriores para o esquema 6. Use **Exportar backup** para mover a campanha entre aparelhos, navegadores, edições ou domínios. A edição local e a hospedada usam armazenamentos distintos. Se o navegador restringir a gravação em arquivos locais, jogue por um servidor local ou exporte seu progresso antes de fechar.

## Publicar no GitHub

1. Extraia o ZIP. Ele contém a pasta **COMISSARIO-CIDADE-EM-COLAPSO**, com o jogo e o código-fonte.
2. Integre os arquivos dessa pasta à pasta de mesmo nome no seu repositório. Preserve a estrutura interna para manter os caminhos de imagens, módulos e cache.
3. Publique no GitHub Pages pela configuração do repositório. O ponto de entrada publicado é `COMISSARIO-CIDADE-EM-COLAPSO/index.html`. O **JOGAR.html** serve como edição portátil e pode ser oferecido como download em um Release.
4. Se quiser atualizar o fluxo existente de testes do repositório, a cópia de referência está em `scripts/github-e2e.yml`.

As versões anteriores podem ser mantidas na pasta `release/` do repositório. Esta edição contém o código, os recursos e o HTML portátil da versão 1.3.0.

## Desenvolvimento e produção

Node.js 24 para ferramentas de desenvolvimento. O jogo executa diretamente no navegador.

```bash
npm run check
npm test
npm run package
```

Consulte [AUDIT.md](AUDIT.md) para o que foi avaliado, [TEST_RESULTS.json](TEST_RESULTS.json) para as verificações desta versão e [PLANO-COMERCIAL.md](PLANO-COMERCIAL.md) para os lotes de produção.

Conceito, direção e imagens de origem: Vale Games / titular do projeto. Os retratos dos oito atendentes e dos quatro interlocutores das temporadas e a cena de plantão são arte gerada para personagens fictícios. A simulação usa situações e protocolos de jogo. As preferências e campanhas são armazenadas no dispositivo.
