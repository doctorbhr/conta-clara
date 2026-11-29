# Conta Clara: pacote do site pronto para publicar

Site estático (sem servidor, sem banco de dados). Basta colocar estes arquivos em uma hospedagem.

## O que tem aqui
- `index.html`, `decimo-terceiro.html`, `rescisao.html`, `financiamento.html`, `cdb-ou-poupanca.html`, `dividas.html`, `limite-mei.html`, `meu-caixa.html`: uma página para cada calculadora, cada uma com título, descrição e perguntas frequentes próprios (isso ajuda a aparecer no Google).
- `pro.html`: página do Conta Clara Pro, para juntar interessados. Fica fora do Google de propósito (`noindex`).
- `politica-de-privacidade.html` e `termos-de-uso.html`: modelos de partida. **Peça a um advogado para revisar** antes de usar comercialmente.
- `app.js`: todo o código e as tabelas fiscais. Um arquivo só para atualizar.
- `PARCEIROS.md`: como entregar a versão com marca própria para escritórios de contabilidade.
- `config.js`: seu e-mail e os links de formulário.
- `robots.txt`, `sitemap.xml`: para o Google encontrar as páginas.
- `testes.js`: testes automáticos das contas (precisa do Node.js, opcional).

## Passo a passo (de 30 a 60 minutos)

**1. Troque os textos de exemplo.** No VS Code: Arquivo > Abrir Pasta (esta pasta). Aperte `Ctrl+Shift+H` (substituir em todos os arquivos) e troque:
- `https://SEU-DOMINIO.com.br` pelo endereço completo do site, com `https://`. Com domínio próprio, por exemplo `https://contaclara.com.br`. Sem domínio, usando o GitHub Pages, algo como `https://seu-usuario.github.io/conta-clara` (o nome depois da barra é o nome do repositório);
- `seu-email@exemplo.com.br` pelo seu e-mail;
- `SEU-NOME-OU-RAZAO-SOCIAL` pelo seu nome ou razão social (MEI ou empresa).

Depois pesquise por `SEU-` e por `seu-email` (inclui `SEU-DOMINIO`). Se não aparecer nenhum resultado, está pronto.

**2. Preencha as datas** de "Última atualização" nas páginas de privacidade e de termos.

**3. Confira as tabelas fiscais** (INSS, Imposto de Renda, limite e salário mínimo do MEI). Elas estão no começo do `app.js` (procure por `INSS`, `IR` e `MEI`). Foram escritas sem conferência em fonte oficial. Use o prompt do arquivo `VERIFICAR_TABELAS.md`, ou confira você mesmo nos sites da Receita Federal, do INSS e do Portal do Empreendedor, e rode `node testes.js`. **Não divulgue o site em larga escala antes disso.**

**4. Coloque no ar.** Suba esta pasta como um repositório público no GitHub e ative o GitHub Pages (Settings > Pages > Deploy from a branch > main > /root). Outras opções gratuitas para sites estáticos: Netlify e Cloudflare Pages. Confira as instruções atuais de cada serviço. O passo a passo com comandos está em `../../00-LEIA-ME-PRIMEIRO.md`.

**5. Domínio.** Registre o domínio (para `.com.br`, no Registro.br, que pede CPF ou CNPJ) e aponte para a hospedagem, conforme o passo a passo da hospedagem escolhida.

**6. Lista de interessados.** Crie um formulário simples (por exemplo no Google Forms) que peça só o e-mail e uma caixa de consentimento. Cole o link `https://...` em `interessadosUrl`, no `config.js`. Faça o mesmo para contadores e empresas em `parceriaUrl`. Se deixar os dois em branco, os botões da página Pro usam o seu e-mail.

**7. Métricas (para saber qual calculadora atrai mais gente).** Escolha um serviço de métricas e cole o script dele no lugar do comentário `MÉTRICAS (opcional)` em cada página (use `Ctrl+Shift+H` para trocar em todas de uma vez). Se usar, atualize a política de privacidade.

**8. Avise o Google.** Depois de publicar, cadastre o site no Google Search Console e envie o `sitemap.xml`.

## Antes de divulgar
- [ ] Textos de exemplo trocados (passo 1) e datas preenchidas (passo 2).
- [ ] Tabelas fiscais conferidas (passo 3) e testes passando.
- [ ] Testei cada calculadora com um caso real que conheço.
- [ ] Formulário ou e-mail da página Pro funcionando.
- [ ] Política de privacidade e termos revisados.

## Como o site pode gerar renda
Veja o arquivo `plano_de_negocio` entregue junto. Resumo: tráfego gratuito pelos vídeos e pelo Google, depois o plano pago para MEI e autônomo (caixa na nuvem, recibos, cobrança por Pix) e parcerias com contadores. O plano pago exige login e pagamento, que não cabem neste pacote estático.
