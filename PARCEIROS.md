# Versão com marca própria (para escritórios de contabilidade e outros parceiros)

Use esta versão para entregar as calculadoras com o nome e a cor do cliente.

## O que você personaliza no `config.js`
| Campo | O que faz | Exemplo |
| --- | --- | --- |
| `marca` | Nome no topo e no título das páginas | `"Contabilidade Exemplo"` |
| `corPrincipal` | Cor de botões e destaques (formato `#RRGGBB`) | `"#0B7A4B"` |
| `corDestaque` | Cor do marca-texto (formato `#RRGGBB`) | `"#C7F0DB"` |
| `ocultar` | Páginas que o cliente não quer | `["pro", "caixa"]` |
| `email` | E-mail de contato do cliente | `"contato@escritorio.com.br"` |

Valores em branco ou inválidos são ignorados e o site continua como o original.

## Passo a passo para cada parceiro
1. Copie a pasta `site` para uma pasta nova, com o nome do cliente.
2. Edite o `config.js` com os dados dele.
3. Em `politica-de-privacidade.html` e `termos-de-uso.html`, troque `SEU-NOME-OU-RAZAO-SOCIAL` e o e-mail pelos do cliente e revise com um advogado. Troque também o texto "Conta Clara" nas descrições das páginas (use `Ctrl+Shift+H` no VS Code).
4. Troque `SEU-DOMINIO.com.br` pelo endereço onde o cliente vai publicar.
5. Coloque no ar na hospedagem do cliente e confira cada página.

## Combinados a definir com cada parceiro (com um advogado)
- Quem atualiza as tabelas a cada virada de ano, e em que prazo.
- Se o parceiro pode remover os avisos de "resultado estimado" (recomendação: não).
- Quem responde por um resultado errado.
- Preço e forma de cobrança.

Veja o documento "Kit de vendas" para a proposta e para o roteiro de conversa.
