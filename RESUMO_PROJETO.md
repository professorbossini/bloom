# Bloom — resumo do projeto

Atualizado em 08/12/2026.

## Contexto e requisitos

Primeira versão de “Bloom, o meu armário de beleza”, no repositório professorbossini/bloom, com gravação direta na main autorizada. React + Vite; interface em português do Brasil, preservando o slogan solicitado em inglês. Visual delicado em rosa, pensado primeiro para celular. Tela inicial com Bloom, “Be beautiful. Be confident. Be free.” e “Seu armário de beleza está vazio”.

## Implementação

- Tela responsiva, ilustração de armário, estado vazio e orientações de instalação.
- PWA com manifesto, tema rosa, ícones de flor PNG 192/512, maskable e Apple Touch Icon.
- Service worker gerado pelo vite-plugin-pwa, cache dos recursos locais e atualização automática.
- Caminho base /bloom/ para GitHub Pages.
- Workflow .github/workflows/deploy.yml: push na main ou execução manual, Node 22, npm ci, build e publicação no Pages.
- README preserva a descrição original e documenta execução, instalação e publicação.

## Validação

npm install e npm run build concluídos com sucesso; manifesto, service worker e precache de 16 entradas gerados. Validação estática dos arquivos de produção realizada. Teste interativo de instalação/offline pendente: o ambiente não possui navegador executável e o download do Chromium foi bloqueado pela rede (HTTP 403).

## Pendências

Ativar Settings → Pages → Source: GitHub Actions e executar o workflow após a ativação. Conferir instalação e recarga sem internet no aparelho real após o primeiro carregamento completo. Edição de produtos e sincronização entre aparelhos continuam fora do escopo.

## Acesso ao repositório

A primeira tentativa de envio foi impedida por falta de permissão de escrita. Em 08/12/2026, o usuário instalou o conector com acesso de escrita e autorizou novamente o envio direto à main, incluindo o workflow. A criação de objetos no repositório foi validada com sucesso.

## Cadastro de produtos — 08/12/2026

Solicitado e autorizado envio direto à main: formulário com nome, marca e cinco categorias; cartões do mais recente ao mais antigo; contador; exclusão com confirmação; persistência local após reabrir. Implementado em Closet.jsx e products.js com localStorage (bloom.products.v1). Campos obrigatórios com remoção de espaços nas extremidades. A interface só confirma alterações após salvá-las; erros de leitura preservam os dados existentes.

Validação: build de produção e quatro testes Node para persistência/ordem/exclusão, campos e categorias, dados corrompidos e falha de gravação. Teste visual e confirmação no aparelho real seguem pendentes devido à indisponibilidade do navegador de testes neste ambiente.

## Controle de validade — 08/12/2026

Implementado campo opcional mês/ano, texto por extenso em português, avisos amarelo (Vence em breve) e vermelho (Vencido), e resumo dos dois grupos no alto do armário. Regra: vence no último dia do mês; de 0 a 30 dias restantes recebe aviso próximo, e só a partir do dia seguinte fica vencido. Comparação por dias do calendário local, sem diferenças de fuso/horário de verão. Atualização ao retornar ao app e a cada minuto.

Compatibilidade: mesma chave bloom.products.v1; produtos antigos permanecem sem campo expiry e sem alertas. Validade nova persiste como AAAA-MM. Data inválida no formulário não é salva.

Validação: nove testes Node aprovados, incluindo limites de 30/31 dias, fim do mês, fevereiro bissexto, virada do ano, resumo e preservação dos cadastros antigos. Build PWA de produção aprovado. Teste visual no aparelho segue pendente. Autorizado envio direto à main.

## Sugestões e ilustrações — 08/12/2026

Autorizado envio à main. Catálogo local com exatamente 100 tipos sem marcas, distribuídos nas cinco categorias; seleção editorial, não ranking de vendas. Busca parcial sem acentos/maiúsculas e aliases como rímel/xampu. Combobox com listbox, navegação por setas, Enter, Escape, clique e toque; seleção preenche categoria e mantém edição manual. Nomes livres continuam permitidos.

Dezenove figuras SVG originais (incluindo genérica) em ProductIcon.jsx. Cartões antigos resolvem o ícone pelo nome, priorizando tipos específicos, sem migrar ou alterar dados. Catálogo/figuras integram o bundle em precache, sem dependências externas em execução.

Validação: 13 testes Node aprovados (catálogo com 100 entradas únicas, categorias, busca/aliases, ícones antigos, nomes livres, validade e persistência); build de produção PWA aprovado.

Verificação adicional da interface em DOM simulado (jsdom): seleção por teclado, categoria automática e editável, nome livre, ícones nos cartões e persistência aprovados. Validação visual em navegador real continua pendente.

## Fotos dos produtos — 08/12/2026

Autorizado envio direto à main. PhotoPicker usa seletor local image/* com capture=environment: solicita câmera no celular e arquivo no desktop, conforme suporte do navegador. Prévia, troca e remoção antes de salvar. Edição de fotos de produtos antigos em diálogo acessível, com Salvar/Cancelar; sem foto, volta o SVG.

Compressão local em canvas para JPEG até 960 px e 180 KiB (base64 adiciona cerca de 33%), com redução adicional se necessário. Sem envio de dados; fotos em IndexedDB bloom-photos/photos, chave igual ao ID do produto. Cadastros anteriores e suas validades mantidos na mesma chave localStorage. Erros de armazenamento/decodificação são informados; durante processamento/gravação, salvar fica indisponível. Exclusão do produto também remove sua foto.

Validação: 17 testes Node aprovados, incluindo IndexedDB entre conexões, troca/remoção, dimensionamento, limite de tamanho e descarte de URL temporária. Teste de interface em DOM simulado aprovado para prévia, remoção/cancelamento, remoção/salvamento, volta da figura, configuração de captura e cadastro sem foto. Build PWA aprovado. Captura física de câmera e validação visual no celular permanecem pendentes.

## Sugestões de marcas — 08/12/2026

Solicitado e autorizado envio direto à main: 100 marcas nacionais e internacionais, sugestões apenas em texto, cadastro livre e funcionamento offline. Implementados brands.js e BrandInput.jsx; catálogo editorial sem alegação de ranking estatístico, complementado pelos catálogos públicos de Beleza na Web e Sephora Brasil. Nenhum logotipo ou imagem de marca utilizado. Busca ignora acentos, espaços e pontuação; seleção por toque/clique ou setas/Enter, Escape fecha. Dados antigos preservados.

Validação: 20 testes Node aprovados; build PWA aprovado com catálogo no bundle em precache. Revisão do componente confirma sugestões somente em texto; teste interativo desta alteração permanece pendente, pois o ambiente temporário de teste DOM da etapa anterior não está mais disponível.

## Integração inicial de IA — 08/12/2026

Autorizado envio direto à main. Worker isolado em ia, com Wrangler e lockfile próprios, implantação por Workers Builds a partir do GitHub. Nome bloom-ia; root directory ia; build vazio; deploy npx wrangler deploy. Segredos de execução OPENAI_API_KEY e BLOOM_CODIGO devem ser criados pelo usuário no painel. OPENAI_MODEL=gpt-5.4-mini em vars, modelo com entrada de imagens, mas endpoint atual recebe apenas texto.

POST /teste aceita pergunta de até 500 caracteres e requer código; body limitado, timeout, resposta curta, store:false e erros sanitizados. CORS exato para https://professorbossini.github.io e https://professorbossini.dev, incluindo preflight OPTIONS sem chamada IA. CORS não substitui autenticação; código é obrigatório. Chave OpenAI somente no Worker.

Tela Inteligência com endereço HTTPS e código em campo senha, salvos no localStorage separado ao testar. Erros de conexão, código e configuração apresentados em português; sem envio de produtos/fotos. Armário e workflow Pages preservados. Documentação completa em ia/README.md.

29 testes aprovados (incluindo autenticação, origens, preflight, limites, erros, contrato OpenAI simulado e configurações locais); build PWA aprovado. Integração real permanece pendente da publicação na Cloudflare e configuração dos segredos pelo usuário. Nenhuma chave real foi fornecida ou usada.

Wrangler deploy --dry-run também validou o pacote do Worker (5,77 KiB), sem implantação e sem segredos. Confirmado que .github/workflows/deploy.yml não foi alterado.

## Identidade visual — 08/12/2026

Autorizado envio direto à main. Nova frase “Beauty starts from within.”; rosa pétala, branco perolado, champagne e detalhes dourados, com superfícies leves, filetes e flor em medalhão. Paleta centralizada em variáveis CSS aplicada ao armário, sugestões, formulário, fotos, avisos e Inteligência. SVG e PNG de instalação (192, 512, maskable e Apple Touch) atualizados; theme_color #F2D4DC, background_color #FFFCF7. Mantidos id, scope, start_url e caminhos dos ícones.

Validação: contraste calculado para botões, avisos e textos auxiliares >=4,5:1; botão principal 8,43:1, vence em breve 6,63:1, vencido 6,19:1. Bordas dos campos >=3:1. Ícone conferido visualmente. 29 testes funcionais aprovados. Nenhuma alteração nos módulos de armazenamento, lógica de cadastro, fotos, validade, IA ou workflow. Produtos e dados locais preservados; nenhuma migração necessária.

## Confirmação Bloom e webcam — 08/12/2026

Autorizado envio direto à main. Substituído window.confirm por BloomDialog com nome do produto, foco inicial em Cancelar, confirmação explícita Excluir, Esc e clique no backdrop cancelando. Falha de persistência mantém a janela e os dados. Modal nativo estilizado e renderizado em portal, com restauração de foco.

Desktop: CameraDialog solicita getUserMedia somente ao abrir por ação do usuário, apenas vídeo; prévia ao vivo, Capturar e Escolher arquivo. Falta de suporte/câmera, permissão negada ou câmera ocupada exibem aviso e mantêm seleção de arquivo. Captura entra no fluxo existente de compressão e prévia; foto só persiste ao salvar. Câmera encerrada ao cancelar, capturar, escolher arquivo, desmontar e ao receber permissão tardia após fechamento. Celulares/iPad mantêm capture=environment.

Validação: build PWA e 32 testes Node aprovados. DOM simulado confirmou os três cancelamentos sem exclusão, confirmação efetiva, captura com vídeo simulado, encerramento de trilhas, fallback por permissão negada e limpeza de permissão tardia. Teste físico da webcam permanece pendente. Armazenamento e demais funções preservados.

## Correção da conexão OpenAI — 11/12/2026

Relato: código incorreto retornava 401, correto retornava mensagem genérica de conexão. Reproduzida a incompatibilidade no workerd local: redirect:error lança TypeError com compatibility_date 2026-12-08 sem fetch_redirect_error. Testes anteriores usavam transporte mock e não validavam essa opção nativa. Corrigido para manual + bloqueio explícito de 3xx, preservando proteção da chave, e wrapper para fetch global.

Erros agora informam códigos fixos, etapa, versão e HTTP da OpenAI quando disponível, sem valores secretos ou conteúdo bruto. Separados conexão, JSON, formato e erros de API; classificações para chave, acesso, modelo, créditos, limite e timeout. Adicionados testes de segurança/diagnóstico, testes Miniflare/workerd com saída interceptada (sem chaves reais) e workflow ia-check.yml. Produção Cloudflare ainda depende de redeploy; sem acesso à conta/segredos reais, teste real autenticado continua pendente.

Validação desta correção: 37 testes aprovados, incluindo dois testes no runtime workerd; Wrangler deploy --dry-run aprovado. Nenhuma alteração no aplicativo, armazenamento local ou workflow de publicação do Pages.

## Cadastro pela foto — 11/12/2026

Usuário confirmou funcionamento da IA e autorizou envio direto à main. Incluído botão Preencher com IA no formulário quando há foto. Usa JPEG já reduzido pelo PhotoPicker (até 960 px/180 KiB), informa envio ao servidor/OpenAI e preenche nome, marca e categoria editáveis; campos incertos vazios, sem salvar automaticamente ou alterar validade. Ausência de configuração orienta à tela Inteligência; offline mantém cadastro manual. Campos ficam bloqueados durante análise, com cancelamento/invalidação ao fechar, trocar ou remover foto e timeout de 30 s.

Worker mantém /teste e acrescenta POST /produto com mesma autenticação/CORS, limite de corpo, validação JPEG, resposta estruturada estrita e categorias permitidas. Não persiste foto/resposta nem registra conteúdo; store:false, no-store, sem Files API. A política de retenção da OpenAI continua sendo a da conta. Diagnósticos seguros preservados, versão ia-2026-12-11.2. Produtos antigos e armazenamento preservados; nenhum novo segredo necessário.

Validação: 42 testes Node aprovados, incluindo integração da nova rota no runtime workerd, autenticação, limites, contrato multimodal, retorno vazio e erros. Build PWA e Wrangler dry-run aprovados. Teste com rótulo real na conta do usuário depende da publicação do Worker.

Verificação adicional em DOM simulado aprovada: configuração ausente, redução da imagem, botão Analisando, bloqueio de salvamento durante análise, preenchimento editável, nenhum salvamento automático, resposta tardia ignorada após remoção da foto, erro detalhado e limpeza ao cancelar. A qualidade da leitura de rótulos reais ainda deve ser conferida pelo usuário.

## Skin Lab — 11/12/2026

Autorizado envio direto à main. Nova tela Skin Lab no menu; perfil editável com os cinco tipos de pele e preocupações (até 600 caracteres). Perfil e rotina com data/contexto em chaves locais independentes. Botão Montar minha rotina envia perfil e até 200 produtos projetados em id/nome/marca/categoria/validade, nunca fotos. IA retorna manhã/noite ordenadas, função por produto, possíveis irritações e faltas genéricas sem marcas. A rotina facial seleciona somente Skincare; isso é informado na tela.

Rota /rotina usa autenticação/CORS e diagnósticos existentes; contrato compartilhado validado nos dois lados, saída estruturada, limite 128 KiB, 45 s no Worker e 55 s no cliente. Bloqueia IDs inexistentes, vencidos, duplicados por período e categorias inadequadas. Vencidos são também calculados e mostrados localmente independentemente da IA. Orientação geral e não substituição de dermatologista sempre visíveis; sem diagnóstico/prescrição, sem alegar conhecer fórmulas por marca. Worker sem persistência; store:false e limitações de retenção do provedor documentadas.

Rotina salva disponível offline; alterações de perfil/armário/mês geram aviso de desatualização; produtos removidos ou vencidos somem dos passos antigos. Cancelamento, timeout, falha na API ou no armazenamento preservam a rotina anterior. Checagem de contexto impede salvar resposta para armário alterado durante a consulta. Produtos e fotos anteriores preservados. Funções de teste e foto mantidas.

Validação: 50 testes Node aprovados, incluindo quatro integrações workerd; build PWA e Wrangler dry-run aprovados. DOM simulado validou perfil persistente, projeção sem fotos, rotina salva/reaberta offline, vencidos, erro detalhado, cancelamento, preservação da rotina e aviso após mudança no armário. Workflow Pages passa a executar também os testes do aplicativo antes do build. Sem teste com chave real ou validação clínica das recomendações. Após deploy, usuário deve conferir o novo Worker, seu perfil, os produtos escolhidos e as orientações reais.

## Beauty Food — 11/12/2026

Autorizado envio direto à main. Nova tela no menu com PhotoPicker compartilhado (câmera móvel, webcam/arquivo desktop), foto reduzida antes de envio explícito. Texto/legenda do componente parametrizados para refeição, preservando cadastro de produtos. POST /refeicao mantém autenticação/CORS e diagnósticos seguros. Saída estruturada distingue reconhecida, sem comida e incerta; faixas min/max para kcal/macros, alimentos, nutrientes com fontes reconhecidas e sugestão simples. Validação recusa valores pontuais, intervalos inconsistentes, números nutricionais na prosa e termos de emagrecimento. Sem reconhecimento não há estimativas inventadas. Aviso permanente de estimativa/nutricionista; prompt sem prescrição de dieta, restrição, metas ou promessas estéticas.

Histórico independente em IndexedDB bloom-meals: foto/data/análise na mesma transação, mais recentes primeiro, consulta offline, detalhes e exclusão confirmada com remoção conjunta. Respostas tardias são ignoradas ao trocar/remover foto ou cancelar. Falta de espaço mostra resultado não salvo e permite nova tentativa. Worker não persiste foto/resposta, store:false/no-store, sem logs de conteúdo; retenção do provedor segue a conta API. Nenhum novo segredo, binding ou alteração nos dados anteriores.

Validação: 59 testes Node aprovados, incluindo cinco casos no workerd; build PWA e Wrangler dry-run aprovados. DOM simulado validou configuração ausente, compressão, faixas, resposta tardia, reabertura offline, erro da API, falha de espaço/nova tentativa e confirmação de exclusão. Foto real/qualidade nutricional e câmera física permanecem para conferência após deploy; testes não usaram chave real.
