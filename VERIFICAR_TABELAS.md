# Conferir as tabelas fiscais (Claude Code, com internet)

Cole o prompt abaixo no Claude Code, na pasta que contém `app.js` e `testes.js`. Ou, se preferir trabalhar na web, cole aqui na conversa do Claude o texto das páginas oficiais e peça a comparação.

```
Você vai conferir e corrigir os parâmetros fiscais do arquivo app.js usando apenas fontes oficiais.

Regras:
- Use somente fontes oficiais: gov.br/receitafederal, gov.br/inss, planalto.gov.br, gov.br/empresas-e-negocios (Portal do Empreendedor), bcb.gov.br.
- Nunca use valores de memória. Se não conseguir abrir a fonte, não altere o valor e me avise.
- Responda e escreva em português do Brasil.

Tarefa:
1. No bloco entre /*LOGIC_START*/ e /*LOGIC_END*/, localize as constantes INSS, IR e MEI.
2. Confira cada item na fonte oficial e registre link e trecho usado:
   a) INSS empregado 2026: faixas, alíquotas e teto.
   b) IRRF mensal 2026: tabela progressiva, parcelas a deduzir, desconto simplificado, dedução por dependente.
   c) Isenção até R$ 5.000 e redução até R$ 7.350 (Lei 15.270/2025): faixas e a fórmula do redutor (978,62 e 0,133145) e a base de comparação.
   d) Salário mínimo de 2026 (usado no DAS do MEI; também o valor padrão do campo na página do MEI).
   e) MEI: limite anual, tolerância de 20%, valores de ICMS e ISS no DAS.
   f) Poupança: regra de rendimento e a faixa de Selic em que muda.
   g) IR regressivo da renda fixa: faixas de prazo e alíquotas.
   h) Prazos do 13º salário (Lei 4.749/1965).
3. Corrija só o que estiver diferente da fonte.
4. Atualize os valores esperados em testes.js calculando-os de forma independente (nunca copiando a saída do código) e rode: node testes.js
5. Atualize os textos das páginas que citam os valores (perguntas frequentes e o rodapé de cada página que lista as tabelas, gerado a partir de app.js).
6. Crie conferencia_tabelas.md com: item, valor antes, valor oficial, fonte (link), data da consulta e status (confirmado ou alterado).
7. Não publique nada. No final, liste o que mudou e o que não conseguiu confirmar.
```
