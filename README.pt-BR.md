# File Path Header README (Português - Brasil)

English: [README.md](README.md)

Adicione cabeçalhos com o caminho relativo do arquivo no topo do seu código com facilidade, usando a extensão File Path Header para Visual Studio Code. Esta extensão foi projetada para melhorar seu fluxo de trabalho, especialmente ao usar modelos de linguagem (LLMs) como ChatGPT, Claude e outros assistentes de IA para escrever e manter código.

## Página da Extensão

- Open VSX: https://open-vsx.org/extension/FlavioCoutinhoGO/file-path-header

## Recursos

- **Cabeçalho automático com caminho do arquivo:** Insere automaticamente o caminho relativo do arquivo como cabeçalho no topo ao abrir o arquivo.
- **Suporte a múltiplas linguagens:** Compatível com JavaScript, TypeScript, Python, Java, C, C++, C#, HTML, CSS, PHP, Ruby, Perl, Lua e outras.
- **Prevenção de duplicidade:** Garante que o cabeçalho só seja adicionado quando ainda não existir.
- **Caminhos incluídos configuráveis:** Permite definir quais diretórios terão cabeçalho de caminho.

![Exemplo](media/preview.png)

## Requisitos

Não há requisitos ou dependências adicionais para usar esta extensão.

## Configurações da Extensão

Esta extensão contribui com as seguintes configurações:

- `filePathHeader.includePaths`: (Padrão: `["src"]`) - Lista de caminhos para incluir cabeçalhos de caminho. Os caminhos são relativos à raiz do workspace.
- `filePathHeader.pathSeparator`: (Padrão: `"auto"`) - Define qual separador usar:
  - `"auto"` - usa o separador do sistema operacional (`/` em Unix-like, `\` no Windows),
  - `"forward"` - (`/`)
  - `"backward"` - (`\`).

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

## Problemas Conhecidos

Não há problemas conhecidos no momento. Se encontrar algum, abra uma issue no repositório GitHub.

## Notas de Versão

### 1.0.1
- Saída de build atualizada de `extension.js` para `extension.cjs`, corrigindo a compatibilidade de ativação/execução da extensão no empacotamento atual (`type: module` + bundle CommonJS).
- Adicionada localização dos metadados da extensão e dos rótulos de comando/configuração (Inglês + Português/Brasil) via arquivos `package.nls`.

### 1.0.0
- Lançamento inicial do File Path Header.
