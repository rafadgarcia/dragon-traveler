# Oracle Scrolls Wallpapers — notas técnicas

## O que é este pacote

Uma página HTML local para pré-visualizar cenas de Oracle Scrolls de Dragon Traveler. Ela combina o fundo de cada cena, a personagem recortada, o nome animado ao fundo e um seletor de personagem/pose. O material está em `wallpaper/oracle-scrolls/`.

O pacote contém seis personagens: Loki, Venus, Cleopatra, Himiko, Prometheus e Gaia. Cada pasta de personagem contém `room.webp`, `figure.webp`, um `preview.jpg` e os vídeos `idle*.mp4` disponíveis. `index.html` usa `scrolls.json` como referência dos nomes e poses. `project.json` descreve um projeto web para Wallpaper Engine; a importação no Wallpaper Engine ainda não foi validada nesta tarefa.

## Origem e direitos

- A página usada para localizar as cenas foi [Dragon Companion — Oracle Scrolls](https://www.dragoncompanion.com/oracle-scrolls.html).
- As imagens e os vídeos locais foram obtidos dos assets associados às cenas apresentadas nessa página. A origem registrada aqui é a página; não foi guardado um inventário das URLs individuais dos arquivos de mídia.
- O site citado e os titulares do jogo mantêm os direitos dos assets. Este pacote é para uso pessoal local. Não publique nem redistribua os assets sem autorização.
- O texto de créditos exibido na página é o nome e o slug da cena, não uma declaração de autoria.

## Poses incluídas

Todas as poses são animadas. A primeira opção de cada personagem usa `figure.mp4` (o vídeo que o site toca na abertura) e cai para a imagem `figure.webp` se o vídeo faltar. Em Prometheus ela se chama "Abertura", porque o Idle 1 do site é outro vídeo, `idle1.mp4`.

| Personagem | Opções mostradas | Vídeos locais |
| --- | --- | --- |
| Loki | Idle 1–5 | figure, idle2–idle5 |
| Venus | Idle 1–4 | figure, idle2–idle4 |
| Cleopatra | Idle 1–3 | figure, idle2–idle3 |
| Himiko | Idle 1–7 | figure, idle2–idle7 |
| Prometheus | Abertura, Idle 1–5 | figure, idle1–idle5 |
| Gaia | Idle 1–6 | figure, idle2–idle6 |

Isso corresponde a 31 arquivos MP4 e 31 opções no seletor.

## Como as cenas animadas são montadas

Os MP4s não são um vídeo comum de personagem sobre fundo. Cada quadro tem duas metades empilhadas:

1. A metade superior contém a imagem colorida da personagem.
2. A metade inferior contém uma máscara em escala de cinza. O canal verde indica a opacidade: valores perto de preto significam transparente e valores claros significam opaco.
3. A página desenha a metade da máscara no canvas visível com um filtro SVG (`#mask`) que transforma o verde em alpha e, em seguida, desenha a metade colorida por cima com `source-in`. Nenhum pixel é lido com `getImageData`, por isso funciona em `file://`.
4. O fundo da cena continua numa camada própria atrás do canvas. O nome animado fica entre o fundo e a personagem.

A conversão é `alpha = clamp((green / 255 - 0.02) / 0.96, 0, 1)`, escrita na `feColorMatrix` do filtro. `requestAnimationFrame` redesenha quando o tempo do vídeo muda. O vídeo fica oculto em um elemento de 2×2 px e serve só como fonte do canvas.

Um quadro do Loki Idle 2 inspecionado com FFmpeg tinha 1920×1772 e 60 fps. Isso é uma observação desse arquivo, não uma medição garantida de todos os vídeos.

## Ferramentas e processo usados

- Navegador para consultar a página de Oracle Scrolls e observar os arquivos associados às poses.
- PowerShell para organizar e mover o pacote para `wallpaper/oracle-scrolls/`.
- Python para conferir estrutura, referências locais e canais de um quadro de diagnóstico.
- FFmpeg 9.1 para extrair um quadro temporário de Loki Idle 2 e examinar os valores RGB da máscara. O PNG temporário foi removido; não é dependência da página.
- HTML, CSS e JavaScript nativos: canvas 2D para a máscara, CSS para a animação de entrada do nome e elementos HTML para os seletores.

O repositório [static-extractor](https://github.com/rafadgarcia/static-extractor) foi considerado e seu README foi consultado numa cópia temporária. Não é usado pelo pacote final e não é uma dependência. Também não há atualmente um script reexecutável de download/extração guardado aqui; os assets extraídos estão organizados diretamente nas pastas de personagem.

## Problemas encontrados e correções

### Fundo preto / personagem ausente em poses de vídeo

Sintoma: Idle 1 estático aparecia, mas poses animadas mostravam uma faixa preta ou nenhum personagem.

Houve duas fragilidades no renderizador:

- O vídeo oculto com `display:none` e a atualização dependente de callback não iniciavam de forma confiável em todas as trocas de pose. O vídeo foi mantido carregado fora da área útil, com 2×2 px e opacidade zero, e a renderização passou a usar um loop `requestAnimationFrame` controlado por um token para cancelar quadros de poses anteriores.
- A causa direta que deixou a personagem totalmente transparente era a leitura da máscara fora do canvas: o vídeo inteiro era desenhado num canvas visível com apenas metade da altura. A metade inferior era cortada, então a máscara lida ficava vazia e o alpha calculado virava zero. A correção criou `workCanvas` com a altura completa do vídeo; o canvas visível continua com metade da altura.
- O botão de ciclo podia criar vários temporizadores depois de ligar/desligar repetidamente. Foi ajustado para limpar o temporizador anterior antes de iniciar outro.

Após essa correção, foram conferidos Loki Idle 2 e Venus Idle 2 pelo navegador, via servidor HTTP local. As duas personagens apareceram sobre os fundos sem a faixa preta. Não foi feita uma revisão visual manual de cada uma das 25 poses animadas.

### Correções de 28/12/2026

As notas acima sobre `workCanvas` descrevem a versão anterior; ele não existe mais.

- **Personagem sumia nas poses animadas ao abrir por `file://`:** `getImageData` gerava `SecurityError`. Substituído pelo filtro SVG descrito acima.
- **Tela preta com ícone de imagem quebrada:** acontece quando as imagens não carregam, por exemplo com a página aberta em um servidor local que já foi encerrado. Agora a cena anterior fica na tela até a nova carregar e, se falhar, aparece uma mensagem.
- **Fundo desalinhado em Gaia:** o fundo usava `cover` e a personagem `contain`. Os dois usam `cover`.
- **Nome cortado:** a fonte diminui quando o nome não cabe na largura.
- **Controles sem volta:** tecla H ou duplo clique na cena mostra os controles de novo.
- **Primeira pose parada:** faltavam os `figure.mp4`. Foram baixados de `https://www.dragoncompanion.com/assets/media/oracle/<slug>/figure.mp4`.
- **Nome opcional:** o botão "Nome: ON/OFF" esconde o nome e o texto do canto, vale para todas as poses e a escolha fica salva no navegador.
- As 31 opções foram conferidas em capturas do Chrome (Linux) via `file://`. O Wallpaper Engine continua sem teste.
- **Vídeos em uso:** a página usa os vídeos originais. A versão com Real-ESRGAN foi testada e recusada por parecer IA; está em `_hd\prontos` e pode ser aplicada com `python _hd\melhorar.py aplicar`.
- **Bordas escuras no recorte:** o recorte agora trata a cor do vídeo como já multiplicada pela transparência, o que corrige as bordas escuras.

### Particularidades e limites

- A página pode ser aberta direto por `file://`; não precisa de servidor local.
- A animação do nome é HTML/CSS e independente do vídeo. O navegador inicia cada letra com atraso curto; os controles permitem escolher personagem e pose, alternar automaticamente a cada oito segundos e esconder os controles.
- `preview.png` é uma captura estática de uma sessão anterior de pré-visualização, anterior à última correção da máscara; pode não mostrar a personagem. Não é usado para renderizar a cena. O `project.json` aponta para `Loki/preview.jpg` como capa.
- A pré-visualização no navegador e o uso como wallpaper do Wallpaper Engine são caminhos distintos. Compatibilidade de importação, comportamento de autoplay e desempenho dentro do Wallpaper Engine ainda precisam de teste no próprio aplicativo.

## Como abrir e depurar

1. Abra `index.html` nesta pasta. Escolha personagem e pose nos dois seletores.
2. `Cycle poses` liga/desliga a troca automática; `Hide controls` esconde os controles.
3. Se uma pose animada ficar vazia, primeiro confira se o arquivo correspondente existe e se o vídeo está carregando. No navegador, um MP4 com 1920×1772 deve alimentar o canvas de altura 886.
4. Se o vídeo carrega, mas a personagem some, confira se o filtro SVG `#mask` está no HTML e se `drawFrame` lê a máscara a partir de `y = videoHeight / 2`.
5. Se aparecer a mensagem "Não consegui carregar", o arquivo citado não está acessível: confira a pasta ou, se a página estiver em `127.0.0.1`, se o servidor ainda está rodando.
6. Ao adicionar ou remover uma pose, altere `data` no `index.html` (é o que a página usa) e mantenha `scrolls.json` igual. `video` é o nome exato do MP4; `still` é a imagem reserva, opcional.

## Continuação sugerida

- Se uma pose for adicionada, repetir a revisão visual dela.
- Registrar as URLs finais de origem de cada asset se o processo de extração for repetido.
- Gerar uma capa atualizada depois que o layout final estiver aprovado e apontar `project.json` para ela.
- Testar a importação e o autoplay dentro do Wallpaper Engine antes de marcar o projeto como pronto para uso nesse aplicativo.
