// src\extension.ts
/**
 * Arquivo principal da extensão "File Path Header".
 * 
 * Este arquivo é responsável por gerenciar o ciclo de vida da extensão (ativação e desativação),
 * registrar comandos no VS Code e escutar eventos de abertura e troca de editores de texto.
 * 
 * Arquitetura:
 * - Entradas: Eventos do VS Code (onDidOpenTextDocument, onDidChangeActiveTextEditor) e comandos manuais.
 * - Processamento: Verifica se o arquivo atual está dentro dos caminhos incluídos nas configurações,
 *   calcula o caminho relativo ao workspace e formata conforme a linguagem do arquivo.
 * - Saída: Modificação do buffer do editor de texto para inserir ou atualizar o cabeçalho com o caminho do arquivo.
 * 
 * Este arquivo interage diretamente com a API do VS Code e utiliza o módulo 'path' para manipulação de diretórios.
 */

import * as vscode from 'vscode';
import * as path from 'path';

/**
 * Interface para o dicionário de traduções.
 */
interface TranslationDict {
    activating: string;
    active: string;
    checkingFile: string;
    noWorkspace: string;
    notInPaths: string;
    unsupportedType: string;
    attempting: string;
    headerUpdated: string;
    headerAdded: string;
    editError: string;
    outputChannelName: string;
}

/**
 * Serviço de tradução para suporte multi-idioma (i18n).
 */
class TranslationService {
    private readonly translations: Record<string, TranslationDict> = {
        'pt-br': {
            activating: "File Path Header está sendo ativado",
            active: "Extensão está ativa e monitorando arquivos.",
            checkingFile: "Verificando arquivo: {0}",
            noWorkspace: "Nenhuma pasta de workspace encontrada para {0}",
            notInPaths: "Arquivo não incluído nos caminhos configurados: {0}",
            unsupportedType: "Tipo de arquivo não suportado: {0}",
            attempting: "Tentando adicionar/atualizar cabeçalho em: {0}",
            headerUpdated: "Cabeçalho atualizado em {0}",
            headerAdded: "Cabeçalho adicionado a {0}",
            editError: "Erro ao aplicar edição em {0}: {1}",
            outputChannelName: "File Path Header"
        },
        'en': {
            activating: "File Path Header is activating",
            active: "Extension is active and monitoring files.",
            checkingFile: "Checking file: {0}",
            noWorkspace: "No workspace folder found for {0}",
            notInPaths: "File not in included paths: {0}",
            unsupportedType: "Unsupported file type: {0}",
            attempting: "Attempting to add/update header in: {0}",
            headerUpdated: "Header updated in {0}",
            headerAdded: "Header added to {0}",
            editError: "Error applying edit to {0}: {1}",
            outputChannelName: "File Path Header"
        }
    } satisfies Record<string, TranslationDict>;

    private readonly currentLang: string;

    constructor() {
        this.currentLang = this.resolveLanguage(vscode.env.language);
    }

    private resolveLanguage(language: string): string {
        const normalizedLanguage: string = language.toLowerCase();

        if (this.translations[normalizedLanguage]) {
            return normalizedLanguage;
        }

        if (normalizedLanguage.startsWith('pt')) {
            return 'pt-br';
        }

        return 'en';
    }

    public t(key: keyof TranslationDict, ...args: string[]): string {
        let msg: string = this.translations[this.currentLang][key];
        args.forEach((arg: string, i: number) => {
            msg = msg.replace(`{${i}}`, arg);
        });
        return msg;
    }

    public get outputChannelName(): string {
        return this.translations[this.currentLang].outputChannelName;
    }
}

/**
 * Classe principal que controla a lógica da extensão.
 * Aplicando o padrão GRASP (Controller) e SOLID (Single Responsibility).
 */
class HeaderController {
    private readonly outputChannel: vscode.OutputChannel;
    private readonly i18n: TranslationService;
    private readonly processingDocs: Set<string>;

    constructor() {
        this.i18n = new TranslationService();
        // Criando canal de saída para logs técnicos da extensão.
        this.outputChannel = vscode.window.createOutputChannel(this.i18n.outputChannelName);
        // Evita concorrência em múltiplos eventos para o mesmo documento.
        this.processingDocs = new Set<string>();
    }

    /**
     * Inicializa os listeners e comandos da extensão.
     * @param context Contexto da extensão fornecido pelo VS Code.
     */
    public initialize(context: vscode.ExtensionContext): void {
        this.log(this.i18n.t('activating'));

        // Registro do comando manual para adicionar o cabeçalho.
        const addCommentCommand: vscode.Disposable = vscode.commands.registerCommand(
            "filePathHeader.addRelativePathComment",
            () => {
                const activeEditor: vscode.TextEditor | undefined = vscode.window.activeTextEditor;
                if (activeEditor) {
                    this.processDocument(activeEditor.document);
                }
            }
        );

        // Inscrição de eventos para monitorar a abertura e troca de documentos.
        context.subscriptions.push(
            addCommentCommand,
            vscode.workspace.onDidOpenTextDocument((doc: vscode.TextDocument) => this.processDocument(doc)),
            vscode.window.onDidChangeActiveTextEditor((editor: vscode.TextEditor | undefined) => {
                if (editor) {
                    this.processDocument(editor.document);
                }
            })
        );

        // Executa no arquivo já aberto ao iniciar, se houver.
        if (vscode.window.activeTextEditor) {
            this.processDocument(vscode.window.activeTextEditor.document);
        }

        this.log(this.i18n.t('active'));
    }

    /**
     * Processa um documento para decidir se deve adicionar/atualizar o cabeçalho.
     * @param document O documento sendo editado.
     */
    private async processDocument(document: vscode.TextDocument): Promise<void> {
        // Ignora documentos que não são arquivos reais (ex: output, debug console, git mesh)
        if (document.uri.scheme !== 'file') {
            return;
        }

        const docKey: string = document.uri.toString();
        if (this.processingDocs.has(docKey)) {
            return;
        }
        this.processingDocs.add(docKey);

        this.log(this.i18n.t('checkingFile', document.fileName));

        const workspaceFolder: vscode.WorkspaceFolder | undefined = vscode.workspace.getWorkspaceFolder(document.uri);
        if (!workspaceFolder) {
            this.log(this.i18n.t('noWorkspace', document.fileName));
            this.processingDocs.delete(docKey);
            return;
        }

        // Verifica se o arquivo deve ser processado baseado nas configurações de 'includePaths'.
        if (!this.shouldProcessFile(document.fileName, workspaceFolder.uri.fsPath)) {
            this.log(this.i18n.t('notInPaths', document.fileName));
            this.processingDocs.delete(docKey);
            return;
        }

        const langId: string = document.languageId;
        const commentStart: string | null = this.getCommentStart(langId);
        const commentEnd: string = this.getCommentEnd(langId);

        if (commentStart === null) {
            this.log(this.i18n.t('unsupportedType', langId));
            this.processingDocs.delete(docKey);
            return;
        }

        this.log(this.i18n.t('attempting', document.fileName));

        const config: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration("filePathHeader");
        const separatorConfig: string = config.get<string>("pathSeparator", "auto");

        // Define o separador de caminho conforme a configuração do usuário.
        let separator: string;
        switch (separatorConfig) {
            case "forward": separator = "/"; break;
            case "backward": separator = "\\"; break;
            default: separator = path.sep; break;
        }

        // Calcula o caminho relativo e ajusta os separadores.
        let relativePath: string = path.relative(workspaceFolder.uri.fsPath, document.fileName);
        if (separator !== path.sep) {
            relativePath = relativePath.split(path.sep).join(separator);
        }

        const headerText: string = `${commentStart}${relativePath}${commentEnd}`;

        // Lógica de verificação sem forçar a abertura da aba.
        const firstLine: vscode.TextLine = document.lineAt(0);
        const secondLine: vscode.TextLine | null = document.lineCount > 1 ? document.lineAt(1) : null;
        const headerRegex: RegExp = new RegExp(`^${this.escapeRegExp(commentStart)}.*`);

        let editRange: vscode.Range | undefined;
        let isUpdate: boolean = false;

        if (headerRegex.test(firstLine.text)) {
            if (firstLine.text !== headerText) {
                editRange = firstLine.range;
                isUpdate = true;
            }
        } else if (secondLine && headerRegex.test(secondLine.text)) {
            if (secondLine.text !== headerText) {
                editRange = secondLine.range;
                isUpdate = true;
            }
        } else {
            // Se não encontrou, preparamos para inserir na primeira linha.
            editRange = new vscode.Range(0, 0, 0, 0);
            isUpdate = false;
        }

        // Se nenhuma mudança for necessária, encerra aqui.
        if (editRange === undefined) {
            this.processingDocs.delete(docKey);
            return;
        }

        // Aplica a edição de forma silenciosa via WorkspaceEdit.
        // Isso evita abrir o arquivo visualmente se ele estiver sendo aberto em background pelo VS Code.
        const workspaceEdit: vscode.WorkspaceEdit = new vscode.WorkspaceEdit();
        if (isUpdate) {
            workspaceEdit.replace(document.uri, editRange, headerText);
        } else {
            workspaceEdit.insert(document.uri, new vscode.Position(0, 0), headerText + "\n");
        }

        try {
            const success: boolean = await vscode.workspace.applyEdit(workspaceEdit);
            if (success) {
                this.log(this.i18n.t(isUpdate ? 'headerUpdated' : 'headerAdded', document.fileName));
            }
        } catch (error: unknown) {
            const errorMessage: string = error instanceof Error ? error.message : String(error);
            this.log(this.i18n.t('editError', document.fileName, errorMessage));
        } finally {
            this.processingDocs.delete(docKey);
        }
    }

    /**
     * Verifica se o arquivo está dentro de um dos diretórios permitidos.
     */
    private shouldProcessFile(fileName: string, workspacePath: string): boolean {
        const config: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration("filePathHeader");
        const includePaths: string[] = config.get<string[]>("includePaths", ["src"]);

        const relativeFile: string = path.relative(workspacePath, fileName);

        return includePaths.some((includeDir: string) => {
            const normDir: string = path.normalize(includeDir);
            const normFile: string = path.normalize(relativeFile);
            return normFile === normDir || normFile.startsWith(normDir + path.sep);
        });
    }

    /**
     * Retorna o início do comentário baseado na linguagem.
     */
    private getCommentStart(languageId: string): string | null {
        const mapping: Record<string, string> = {
            "javascript": "// ",
            "javascriptreact": "// ",
            "typescript": "// ",
            "typescriptreact": "// ",
            "java": "// ",
            "c": "// ",
            "cpp": "// ",
            "csharp": "// ",
            "objective-c": "// ",
            "swift": "// ",
            "go": "// ",
            "dart": "// ",
            "rust": "// ",
            "python": "# ",
            "shellscript": "# ",
            "yaml": "# ",
            "dockerfile": "# ",
            "ruby": "# ",
            "perl": "# ",
            "php": "// ",
            "lua": "-- ",
            "vb": "' ",
            "sql": "-- ",
            "html": "<!-- ",
            "xml": "<!-- ",
            "svg": "<!-- ",
            "svelte": "<!-- ",
            "css": "/* ",
            "scss": "/* ",
            "less": "/* "
        } satisfies Record<string, string>;

        return mapping[languageId] || null;
    }

    /**
     * Retorna o fim do comentário baseado na linguagem.
     */
    private getCommentEnd(languageId: string): string {
        const endMapping: Record<string, string> = {
            "html": " -->",
            "xml": " -->",
            "svg": " -->",
            "svelte": " -->",
            "css": " */",
            "scss": " */",
            "less": " */"
        } satisfies Record<string, string>;

        return endMapping[languageId] || "";
    }

    /**
     * Escapa caracteres especiais para uso em expressões regulares.
     */
    private escapeRegExp(text: string): string {
        return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    /**
     * Registra log no console e no output channel da extensão.
     */
    private log(message: string): void {
        // eslint-disable-next-line no-console
        console.log(message);
        this.outputChannel.appendLine(message);
    }
}

// Instância singleton do controlador para gerenciar a ativação.
const controller: HeaderController = new HeaderController();

/**
 * Função de ativação chamada pelo VS Code.
 */
export function activate(context: vscode.ExtensionContext): void {
    controller.initialize(context);
}

/**
 * Função de desativação chamada pelo VS Code.
 */
export function deactivate(): void {
    // Limpeza se necessário.
}
