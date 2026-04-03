# File Path Header README (Português - Brasil)

English: [README.md](README.md)

Adicione cabeçalhos com o caminho relativo do arquivo no topo (ou no rodapé) do seu código com facilidade, usando a extensão `File Path Header` para Visual Studio Code ou IDE compatível com OpenVSX. Esta extensão foi projetada para melhorar seu fluxo de trabalho, especialmente ao usar modelos de linguagem (LLMs) como ChatGPT, Claude e outros assistentes de IA para escrever e manter código.

## Página da Extensão

- Open VSX: https://open-vsx.org/extension/FlavioCoutinhoGO/file-path-header
- VS Code Marketplace: https://marketplace.visualstudio.com/items?itemName=FlavioCoutinhoGO.file-path-header

## Recursos

- **Cabeçalho automático com caminho do arquivo:** Insere automaticamente o caminho relativo do arquivo como cabeçalho no topo (ou rodapé) ao abrir o arquivo.
- **Suporte a múltiplas linguagens:** Compatível com JavaScript, TypeScript, Python, Java, C, C++, C#, HTML, CSS, PHP, Ruby, Perl, Lua e outras.
- **Prevenção de duplicidade:** Garante que o cabeçalho só seja adicionado quando ainda não existir.
- **Caminhos incluídos configuráveis:** Permite definir quais diretórios terão cabeçalho de caminho.
- **Posição configurável do cabeçalho:** Alterne entre cabeçalho e rodapé; ao mudar essa opção, o comentário já existente é movido automaticamente para o novo local.
- **Template flexível:** Use os placeholders `{path}`, `{directory}`, `{filename}`, `{workspaceFolder}` e `{workspaceName}` (com barra final para diretórios) para compor o comentário que quiser.
- **Modo de aplicação e comando em lote:** Escolha entre `all` e `missingOnly` no comportamento automático e execute `Update All Relative Path Comments` para atualizar todos os arquivos elegíveis com feedback de progresso/cancelamento.

![Exemplo](media/preview.png)

## Requisitos

Não há requisitos ou dependências adicionais para usar esta extensão.

## Configurações da Extensão

Esta extensão contribui com as seguintes configurações:

- `filePathHeader.includePaths`: (Padrão: `["src"]`) - Lista de caminhos para incluir cabeçalhos de caminho. Os caminhos são relativos à raiz do workspace. A extensão só vai atuar nos caminhos declarados aqui.
- `filePathHeader.pathSeparator`: (Padrão: `"auto"`) - Define qual separador usar:
  - `"auto"` - usa o separador do sistema operacional (`/` em Unix-like, `\` no Windows),
  - `"forward"` - (`/`)
  - `"backward"` - (`\`).
- `filePathHeader.position`: (Padrão: `"header"`) - Define onde inserir o comentário de caminho:
  - `"header"` - topo do arquivo
  - `"footer"` - rodapé do arquivo
  - Quando essa opção muda, a extensão move automaticamente o comentário existente do topo para o rodapé (ou vice-versa).
- `filePathHeader.headerTemplate`: (Padrão: `"{path}"`) - Template para montar o conteúdo do comentário.
  - Placeholders suportados: `{path}`, `{directory}`, `{filename}`, `{workspaceFolder}`, `{workspaceName}`
- `filePathHeader.applyMode`: (Padrão: `"all"`) - Controla o comportamento de atualização tanto na abertura de arquivo quanto no comando em lote.
  - `"all"` - cria/atualiza/move comentários existentes conforme as configurações atuais
  - `"missingOnly"` - insere comentário apenas em arquivos que ainda não têm comentário

`filePathHeader.pathSeparator` controla como o caminho aparece no comentário de cabeçalho.
Exemplo para o mesmo arquivo:
- `"auto"`: usa o separador padrão do seu sistema
- `"forward"`: `src/components/Button.tsx`
- `"backward"`: `src\components\Button.tsx`

Por padrão, apenas arquivos na pasta "src" terão cabeçalho adicionado. Você pode personalizar esse comportamento nas configurações do VS Code.

### Como personalizar caminhos incluídos

1. Abra as configurações do VS Code (Arquivo > Preferências > Configurações)
2. Pesquise por "File Path Header"
3. Encontre a configuração "Include Paths"
4. Clique em "Edit in settings.json"
5. Adicione ou altere o array `filePathHeader.includePaths`. Exemplo:

```json
{
  "filePathHeader.includePaths": ["src", "tests", "lib"]
}
```

Essa configuração adicionará cabeçalhos nos arquivos das pastas "src", "tests" e "lib", incluindo subpastas.

### Como personalizar o separador

1. Abra as configurações do VS Code (Arquivo > Preferências > Configurações)
2. Pesquise por "File Path Header"
3. Encontre a configuração "Separator"
4. Clique em "Edit in settings.json"
5. Adicione ou altere `filePathHeader.pathSeparator`. Exemplo:

```json
{
  "filePathHeader.pathSeparator": "forward"
}
```

### Como personalizar o template

```json
{
  "filePathHeader.headerTemplate": "{filename} - {path}"
}
```

Placeholders disponíveis:
- `{path}`
- `{filename}`
- `{workspaceFolder}`
- `{workspaceName}`

### Comando de atualização em lote

Use `File Path Header: Update All Relative Path Comments` na Command Palette para atualizar todos os arquivos elegíveis de uma vez.

## Problemas Conhecidos

Não há problemas conhecidos no momento. Se encontrar algum, abra uma issue no repositório GitHub.

## Notas de Versão

### 1.1.0
- Adicionada a configuração `filePathHeader.position` com opções `header`/`footer`.
- Implementada a troca automática da posição do comentário quando a configuração muda (header <-> footer), evitando duplicidade.
- Adicionada a configuração `filePathHeader.headerTemplate` com placeholders (`{path}`, `{filename}`, `{workspaceFolder}`, `{workspaceName}`).
- Adicionado o comando `Update All Relative Path Comments` para atualização em lote com progresso/cancelamento.
- Adicionado o link do VS Code Marketplace na documentação da extensão.

### 1.0.1
- Saída de build atualizada de `extension.js` para `extension.cjs`, corrigindo a compatibilidade de ativação/execução da extensão no empacotamento atual (`type: module` + bundle CommonJS).
- Adicionada localização dos metadados da extensão e dos rótulos de comando/configuração (Inglês + Português/Brasil) via arquivos `package.nls`.

### 1.0.0
- Lançamento inicial do File Path Header.
