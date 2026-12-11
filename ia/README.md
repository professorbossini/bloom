# Bloom IA

Cloudflare Worker independente do site React. O deploy do GitHub Pages permanece na raiz, sem alterações no workflow. Este Worker atende somente `POST /teste`, com JSON `{ "pergunta": "Olá!" }`, e devolve `{ "resposta": "..." }`.

## Publicar pelo painel da Cloudflare

1. Acesse https://dash.cloudflare.com e abra **Workers & Pages → Create application → Connect GitHub** (ou **Import a repository**).
2. Autorize acesso ao repositório **professorbossini/bloom** e selecione-o. Crie uma aplicação **Workers**, não um projeto Pages.
3. Configure:

| Campo | Valor |
| --- | --- |
| Nome do Worker | `bloom-ia` (igual ao Wrangler) |
| Branch de produção | `main` |
| Root directory / Diretório raiz | `ia` |
| Build command / Comando de build | deixar vazio |
| Deploy command / Comando de deploy | `npx wrangler deploy` |

4. Clique em **Deploy**. O Worker pode ser publicado antes dos segredos; até configurá-los, recusará o teste com erro de configuração.
5. Abra o Worker **bloom-ia → Settings → Variables and Secrets → Add**. Selecione o tipo **Secret** e crie os dois segredos abaixo. São segredos de execução do Worker, não variáveis de build.

| Nome | Conteúdo |
| --- | --- |
| `OPENAI_API_KEY` | Sua chave da API OpenAI, criada no painel da OpenAI |
| `BLOOM_CODIGO` | Um código privado escolhido por você; prefira um código longo, com letras e números, sem espaços nas extremidades |

6. Salve e publique as alterações (**Deploy**, quando solicitado).
7. Copie a URL HTTPS `https://bloom-ia.<sua-conta>.workers.dev` exibida em **Domains & Routes**. Não precisa criar domínio próprio para o Worker.
8. Abra o Bloom publicado em um dos domínios permitidos e entre em **Inteligência**. Informe a URL e o mesmo código `BLOOM_CODIGO`; pressione **Testar**. Não coloque a chave OpenAI no aplicativo.

Os próximos pushes na main serão publicados pela integração Git da Cloudflare. Opcionalmente, limite os Build watch paths a `ia/**` para evitar deploys do Worker em alterações só do front-end. Não crie uma segunda publicação Cloudflare Pages para o Bloom.

## Modelo

`OPENAI_MODEL` está no campo `vars` de `wrangler.jsonc`, inicialmente `gpt-5.4-mini`. Ele aceita texto e imagens, mas esta etapa transmite apenas texto. Para trocar, edite esse valor no repositório e publique; escolha um modelo compatível com a Responses API e com `max_output_tokens`. O arquivo Wrangler é a fonte de configuração; uma edição só no painel pode ser substituída no próximo deploy.

A conta/projeto da API OpenAI precisa ter acesso ao modelo e créditos ou faturamento disponível. As chamadas podem gerar cobrança na OpenAI. O Worker usa `store: false`; isso não altera outras políticas de retenção do provedor.

## Acesso e dados

- Origens exatas permitidas: `https://professorbossini.github.io` e `https://professorbossini.dev`. Não inclui www, localhost, HTTP nem outros subdomínios. CORS trabalha por origem, não por caminho `/bloom/`.
- O POST exige `X-Bloom-Codigo`, enviado com `encodeURIComponent` e comparado ao segredo por hashes de tamanho fixo. O preflight OPTIONS permite ao navegador preparar o POST, sem chamar a IA.
- CORS restringe os navegadores; clientes externos podem falsificar Origin. A autenticação efetiva é o código privado. Esta etapa não implementa contas individuais nem cota por usuário; não compartilhe o código publicamente.
- A pergunta tem até 500 caracteres, o corpo até 4096 bytes, a saída até 512 tokens e há timeout de 25 segundos para a OpenAI.
- Segredos não são incluídos no repositório, no front-end ou em mensagens de erro. Não há logs de perguntas, códigos ou chaves no código do Worker. Nunca coloque segredos em `vars`, `VITE_*`, README ou commits.
- O navegador guarda somente endereço e código no localStorage sob `bloom.ia.settings.v1`, ao pressionar Testar. O código é enviado ao Worker via HTTPS. A pergunta é enviada à OpenAI pelo Worker; produtos e fotos não são enviados. A resposta não é persistida.
- Os dados locais são separados por origem: trocar de github.io para professorbossini.dev requer informar novamente as configurações naquele domínio.
- A tela pode abrir offline, mas o teste exige internet. O armário, fotos e sugestões continuam offline.

## Verificação local

Use Node 22.12 ou superior. Dentro de `ia`:

```sh
npm ci
npm test
npm run check
```

`check` valida o bundle com `wrangler deploy --dry-run`, sem publicar nem chamar OpenAI. Para desenvolvimento local, `npm run dev`; o acesso da interface continua restrito às origens de produção especificadas. Não remova a verificação de origem para publicar.

## Diagnóstico

- 401: confira o código de acesso.
- 403 ou erro de CORS: confira o domínio no qual abriu o Bloom.
- 503: faltam os segredos ou o modelo no Worker.
- 429: confira limites/créditos na OpenAI.
- 502: confira chave, acesso ao modelo e disponibilidade da API.
- 504: a OpenAI demorou para responder.
- A raiz do Worker aberta diretamente em uma aba não é uma tela: use Testar dentro do Bloom.

## Documentação oficial consultada

- https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.openai.com/api/docs/models/gpt-5.4-mini
- https://developers.openai.com/api/reference/resources/responses/methods/create

## Diagnóstico do runtime (correção de 11/12/2026)

O antigo `redirect: "error"` era recusado pelo workerd na data de compatibilidade 2026-12-08 sem a flag fetch_redirect_error. O erro foi reproduzido localmente antes de qualquer chamada externa. Agora usamos `redirect: "manual"` e recusamos explicitamente respostas 3xx, sem seguir Location ou encaminhar credenciais. A função nativa fetch também é chamada por um wrapper para preservar seu contexto.

As mensagens trazem um código estável, etapa, versão e, se disponível, status HTTP da OpenAI. Exemplos: IA_CHAVE_RECUSADA, IA_CREDITOS, IA_MODELO, IA_REQUISICAO, IA_REDE, IA_JSON, IA_TIMEOUT e IA_REDIRECT. Copie a mensagem exibida no Bloom para diagnóstico. Ela não contém a chave, o código de acesso, a pergunta, headers, Location, stack trace ou mensagens livres do provedor.

O catch anterior também tratava falhas de leitura/JSON como erro de conexão; essas etapas agora são separadas. As origens permitidas, o código obrigatório e o modelo permanecem iguais. Não é necessário recriar os segredos: aguarde o deploy automático da Cloudflare ou execute Retry build/Deploy no painel.

`npm test` agora inclui Miniflare/workerd usando a mesma data de compatibilidade do Wrangler, com o fetch nativo do Worker e saída HTTP interceptada localmente. Não usa chaves reais nem chama a OpenAI. Um teste confirma sucesso e outro garante que redirects não chamam o destino. O workflow Verificar Worker IA executa esses testes a cada alteração no servidor; o workflow do GitHub Pages segue intacto.

Referência: https://developers.cloudflare.com/changelog/post/2026-11-28-fetch-redirect-error/

## Cadastro pela foto

`POST /produto` recebe `{ "foto": "data:image/jpeg;base64,..." }` com a mesma origem e cabeçalho `X-Bloom-Codigo` de `/teste`. Aceita somente JPEG de até 180 KiB; limita o corpo a 250 KiB e recusa URLs externas. O navegador já redesenha a foto (máximo 960 pixels no lado maior), remove metadados e reduz o arquivo antes do envio.

Retorna `produto` com `nome`, `marca` e `categoria` (Skincare, Maquiagem, Cabelo, Corpo, Perfume ou vazio). A extração usa imagem e JSON Schema estrito na Responses API; campos incertos devem ser vazios. O Worker valida a resposta e mantém os diagnósticos seguros. O usuário confere e edita antes de salvar, sem salvamento automático. A validade não é alterada.

O Worker não persiste foto ou resposta, não registra os conteúdos, usa `Cache-Control: no-store` e solicita `store: false` à OpenAI. A foto é enviada à OpenAI somente por ação explícita; isso não constitui garantia de retenção zero pelo provedor, que segue as políticas da conta API. Nenhum upload é feito à API Files.

Publicação: aguarde o build da branch main no Workers Builds (ou publique novamente no painel). Não há novos segredos, variáveis ou bindings. Confira uma foto nítida, uma com rótulo ilegível, edição dos campos sugeridos, troca/remoção durante a análise, ausência de configuração e continuidade de `/teste`.

Documentação da integração: https://developers.openai.com/api/docs/guides/images-vision e https://developers.openai.com/api/docs/guides/structured-outputs.

## Skin Lab

`POST /rotina` recebe `perfil` (`tipo`: seca, oleosa, mista, normal ou sensível; `preocupacoes`: texto até 600 caracteres) e `produtos` (até 200 objetos contendo somente id, name, brand, category e expiry). Validade é mês/ano ISO ou string vazia. IDs servem apenas para vincular os passos aos itens cadastrados. Fotos e campos extras são recusados. Corpo limitado a 128 KiB; mesma autenticação e CORS das demais rotas.

Resposta `rotina` contém manha/noite (listas ordenadas de produtoId e funcao), alertas e faltando (tipos genéricos, sem marcas para comprar). Produtos vencidos ou fora de Skincare não são elegíveis; IDs inexistentes/repetidos e campos inválidos causam erro seguro. A validade é considerada até o fim do mês, no calendário de São Paulo. O modelo recebe instruções para não diagnosticar, prescrever ou inferir fórmulas pela marca; a compatibilidade completa não pode ser avaliada sem ingredientes. A interface sempre mostra o aviso de orientação geral, calcula vencidos independentemente da IA e avisa quando a rotina salva está desatualizada.

Perfil: `bloom.skin.profile.v1`. Rotina, data e contexto da geração: `bloom.skin.routine.v1`. Ambos ficam somente no armazenamento do navegador; envio ao Worker/OpenAI ocorre ao pedir uma rotina. A leitura da rotina salva funciona offline. Produtos removidos/vencidos são ocultados dos passos antigos; mudanças no perfil, armário ou mês pedem nova análise. Falhas/cancelamentos não substituem a rotina anterior. Timeout: 45 s no Worker e 55 s no cliente. Sem persistência no Worker, sem log dos conteúdos, store:false na OpenAI; permanecem as políticas de retenção da conta API.

Publicação: aguarde o build da main no Cloudflare Workers Builds. Sem novos segredos, bindings ou mudanças de modelo. Teste perfil, rotina com produtos Skincare, aviso de vencidos, armário vazio, reabertura offline, alteração do armário e continuidade de /teste e /produto. A nova suíte também roda no runtime workerd com saída interceptada.

Referências para os limites da orientação: American Academy of Dermatology, ordem de aplicação (https://www.aad.org/public/everyday-care/skin-care-basics/care/apply-skin-care-certain-order) e irritação/teste de produtos (https://www.aad.org/public/everyday-care/skin-care-secrets/prevent-skin-problems/test-skin-care-products). Não se trata de validação clínica da saída do modelo.

## Beauty Food

`POST /refeicao` recebe somente `foto` como data URL JPEG reduzida (até 180 KiB, corpo até 250 KiB), com o mesmo código e CORS. A rota usa visão e JSON Schema estrito, com timeout de 45 s; o cliente aguarda até 55 s. Resposta `analise`: status reconhecida/nao_alimento/incerta, descricao, alimentos, estimativas, nutrientes e sugestao. Calorias em kcal e macronutrientes em gramas são sempre faixas inteiras min/max, com amplitude mínima; valores pontuais, invertidos, negativos ou excessivamente estreitos são recusados. Se não houver comida ou reconhecimento suficiente, estimativas=null e listas vazias, sem inventar valores.

Nutrientes precisam citar fontes da própria lista reconhecida. A orientação é educativa sobre funções gerais na manutenção de pele/cabelo/unhas, sem promessa estética, diagnóstico, dieta, metas ou emagrecimento. Próxima refeição recebe uma sugestão simples de variedade, sem quantidades. A precisão não pode ser estabelecida por uma foto: porção, óleos e preparo são incertos. Aviso permanente de estimativas e não substituição de nutricionista.

Histórico local no IndexedDB `bloom-meals`, store `analyses`: data, foto reduzida e análise gravadas atomicamente. Consulta offline, detalhes expansíveis, exclusão confirmada em janela Bloom (Esc/clique fora cancelam), foto e análise excluídas juntas. Falha de gravação mostra resultado não salvo e permite tentar salvar novamente; sem alegar sucesso. Troca/remoção da foto e cancelamento invalidam respostas tardias. Nenhuma alteração nos bancos de produtos/fotos ou no Skin Lab.

Worker não persiste nem registra foto/resposta; no-store e store:false, sem Files API. A OpenAI recebe a imagem por solicitação explícita e mantém as políticas de retenção da conta API. Publique a main pelo Workers Builds; não há novos segredos ou bindings. Confira foto de refeição, foto sem comida, reabertura offline e exclusão. A estimativa real do modelo ainda requer conferência após deploy.

Referências educativas: NIH/ODS — vitamina C e colágeno (https://ods.od.nih.gov/factsheets/VitaminC-consumer/), zinco e síntese proteica (https://ods.od.nih.gov/factsheets/Zinc-HealthProfessional/); FDA — porções e valores nutricionais (https://www.fda.gov/food/nutrition-facts-label/serving-size-nutrition-facts-label). Não constituem validação nutricional das estimativas do modelo.
