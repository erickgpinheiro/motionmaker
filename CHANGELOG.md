# Novidades do MotionMaker

## 0.2.0 (14/12/2026)

O vídeo agora nasce de uma direção, não de um modelo de tela.

- **Direção antes do roteiro.** Seis decisões de diretor no topo do `ROTEIRO.md`: o objeto do negócio, o palco onde o
  vídeo inteiro acontece, uma ideia visual que passa no teste da troca, a técnica principal, a cor e a letra do
  negócio, e o fecho do conceito (`referencias/direcao.md`).
- **Repertório de 22 técnicas** com quando usar, os blocos e as medidas (`referencias/tecnicas.md`), no lugar dos seis
  estilos.
- **Composição de tela cheia:** peça principal com pelo menos 650 px de largura, no máximo 40% de área lisa, título de
  cartaz, texto que mora no palco e muda de lugar a cada cena, enquadramentos variados. A área segura vale só para o
  texto: o desenho passa da borda.
- **Ritmo na grade da batida:** um acontecimento a cada 0,5 a 1 s, `sons.mjs grade` para pôr as trocas nas batidas,
  regras de variedade de entrada e de troca.
- **Trilha sintetizada** (`{ som: "trilha", bpm, clima, quebras }`): bumbo, palma, chimbal, baixo e acorde, nos climas
  pulso, quente e tenso, com a quebra antes da revelação. Sem licença e sem crédito.
- **Autoconferência obrigatória:** lista de reprovação com nove sinais de modelo pronto, `conferencia/AUTOCONFERENCIA.md`
  com os 16 quadros da folha, e a entrega só com tudo em "passa".
- **Medidas novas no `render.mjs`:** parado até 2% (antes 15%), nenhum trecho parado de 0,5 s, o maior intervalo sem
  acontecimento, a área lisa de cada quadro, as letras pequenas do `index.html`, o fecho de modelo, e a folha do ritmo
  (4 quadros por segundo).
- **Acabamento de entrega:** rastro de movimento do motor (`data-motion-blur="on"`), `render.mjs --acabamento` (grão,
  vinheta e aberração de lente) e `scripts/pos.mjs` (camada de pós, rampa de velocidade com quadros inventados pelo
  movimento, quadros com grade para colar texto em quem se mexe).
- **Molde novo:** o projeto de partida mostra um palco em tela cheia com o objeto grande, o texto atrás do objeto e o
  fecho que nasce da ideia, no lugar do cartão no fundo escuro.

## 0.1.0 (12/12/2026)

Primeira versão: roteiro, marca, cenas para aprovar, montagem com som e conferência, no Claude Code e no Codex.
