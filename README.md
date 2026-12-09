# Bloom

Meu armário de beleza: o primeiro app que eu criei.

Aplicativo React + Vite em português do Brasil, com visual rosa e layout responsivo. Cadastre produtos com nome, marca e categoria (Skincare, Maquiagem, Cabelo, Corpo ou Perfume). O armário mostra cartões do mais recente ao mais antigo, contador e exclusão com confirmação. Os dados ficam no localStorage deste navegador e aparelho, inclusive após fechar e reabrir o aplicativo. Limpar os dados do navegador remove os cadastros; não há sincronização entre aparelhos.

## Executar localmente

Use Node.js 22.12 ou superior.

```sh
npm ci
npm run dev
```

## Gerar e conferir a versão de produção

```sh
npm run build
npm run preview
```

Abra o endereço informado pelo Vite, com o caminho `/bloom/`. O service worker é gerado no build de produção. Depois de carregar a página e aparecer a mensagem de disponibilidade offline, desligue a conexão e recarregue a página.

## Publicar no GitHub Pages

1. No repositório, abra **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Abra **Actions → Publicar Bloom no GitHub Pages → Run workflow**, escolha `main` e execute. Se uma execução anterior falhou porque o Pages ainda estava desativado, também é possível usar **Re-run all jobs**.
4. Aguarde os trabalhos de preparação e publicação terminarem com sucesso.

Endereço: https://professorbossini.github.io/bloom/

Cada novo push na `main` publica uma atualização. O workflow utiliza o token automático do GitHub; não requer um token pessoal nem secrets adicionais.

## Instalar e usar offline

No Android e em navegadores compatíveis no computador, use **Instalar Bloom** quando o botão aparecer, ou a opção de instalação do navegador. No iPhone/iPad, abra no Safari e use **Compartilhar → Adicionar à Tela de Início**.

O primeiro acesso precisa de internet até que os arquivos sejam armazenados. Depois disso, a tela funciona offline. Se os dados do navegador forem apagados, será necessário um novo acesso online. Fontes, ícones e arquivos do aplicativo não dependem de serviços externos em tempo de execução.

## Testar a persistência

```sh
node --test tests/*.test.js
```

## Validade dos produtos

A validade é opcional, com mês e ano. O cartão exibe, por exemplo, “Vence em março de 2027”. O produto é considerado válido até o último dia do mês informado. O aviso amarelo “Vence em breve” aparece quando faltam de 0 a 30 dias; a partir do dia seguinte ao vencimento, aparece “Vencido” em vermelho. O resumo do armário conta os dois grupos. O cálculo usa a data local do aparelho e é atualizado ao voltar ao app e a cada minuto enquanto aberto.

Cadastros anteriores continuam preservados e sem validade. Não há migração destrutiva nem mudança na chave de armazenamento.

## Sugestões e figuras

O nome do produto oferece sugestões de uma seleção editorial de 100 tipos comuns de beleza no Brasil, sem marcas (não é um ranking estatístico). A busca aceita partes do nome e ignora acentos e maiúsculas. É possível escolher com toque, clique ou setas e Enter; Escape fecha a lista. Escolher uma sugestão preenche a categoria, que continua editável. Nomes livres também são aceitos.

As figuras SVG foram desenhadas no próprio código e acompanham o aplicativo, sem imagens externas. Produtos antigos recebem a figura pelo nome, sem regravação dos cadastros. Nomes reconhecidos com complementos usam o tipo mais específico; nomes desconhecidos usam a figura genérica. Catálogo e figuras integram o pacote salvo pelo PWA para uso offline.

## Fotos dos produtos

Use **Tirar foto** no cadastro: no celular, o seletor solicita a câmera traseira; no computador, abre uma janela com webcam ao vivo e a alternativa de escolher um arquivo. A opção exata de câmera/galeria depende do navegador e do aparelho. Uma prévia permite trocar ou remover a foto antes de salvar. Nos cartões, **Adicionar foto** ou **Alterar foto** abre a edição; **Cancelar** mantém a foto anterior. Sem foto, o produto mantém sua ilustração.

As fotos são reduzidas localmente para JPEG, até 960 pixels no maior lado e 180 KiB de imagem (a representação em texto adiciona cerca de 33%). O aplicativo remove metadados ao redesenhar a imagem. Arquivos originais de até 25 MiB são aceitos; formatos que o navegador não decodifica exibem uma mensagem para escolher JPEG ou PNG.

As fotos ficam em IndexedDB, separadas dos cadastros em localStorage, sem upload para servidor ou sincronização entre aparelhos. Funcionam offline depois que o PWA estiver disponível offline. Limpar os dados do site remove também as fotos.

## Sugestões de marcas

O campo Marca sugere 100 marcas nacionais e internacionais conhecidas no Brasil, apenas em texto. A seleção editorial não representa um ranking de vendas; foi complementada pelos catálogos brasileiros de Beleza na Web e Sephora. A busca ignora acentos, pontuação e maiúsculas. É possível selecionar com toque, clique ou setas/Enter; Escape fecha as sugestões. Marcas fora da lista continuam aceitas. A lista está incluída no aplicativo e funciona offline, sem consultar serviços externos.

## Inteligência

A tela Inteligência permite salvar localmente o endereço do servidor e o código de acesso, e testar uma pergunta curta. O Worker está em [ia](ia/README.md), com instruções completas para publicar pelo GitHub na Cloudflare. OPENAI_API_KEY fica somente no segredo do Worker, nunca no aplicativo. O teste requer internet e não envia produtos ou fotos. O workflow do GitHub Pages permanece inalterado.

## Identidade visual

Frase: “Beauty starts from within.” Paleta rosa pétala (#F2D4DC), branco perolado (#FFFCF7), champagne (#F2E5D2) e detalhes dourados (#A4824A), com textos e botões em tons escuros para leitura. A identidade abrange todas as telas, ilustrações, ícones instaláveis e tema do PWA. A atualização é visual e não altera armazenamento ou funcionalidades.

## Confirmação e webcam

Excluir abre uma janela do Bloom com o nome do produto. Somente o botão Excluir confirma; Cancelar, Esc ou clicar fora fecham sem apagar.

No computador, Tirar foto/Trocar foto abre a webcam dentro do Bloom. Capturar gera uma imagem local, que segue para a prévia e compressão já existentes. Escolher arquivo funciona mesmo sem câmera ou com permissão negada. Cancelar, Esc ou clicar fora encerram a captura. Todas as trilhas da câmera são desligadas ao sair, inclusive se a permissão chegar após fechar. No celular, o seletor de câmera nativo permanece. Nenhum áudio é solicitado; não há envio de imagem para servidor.
