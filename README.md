# Bloom

Meu armário de beleza: o primeiro app que eu criei.

Aplicativo React + Vite em português do Brasil, com visual rosa e layout responsivo. A primeira versão apresenta o armário vazio; cadastro de produtos não faz parte desta etapa.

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
