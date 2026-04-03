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
import { buildHeaderContentFromTemplate } from './headerContent.js';

type HeaderPosition = "header" | "footer";
type ApplyMode = "all" | "missingOnly";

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
    updateAllStart: string;
    updateAllDone: string;
    updateAllCancelled: string;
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
            updateAllStart: "Atualizando cabeçalhos em todos os arquivos elegíveis...",
            updateAllDone: "Atualização em lote concluída. Arquivos modificados: {0}",
            updateAllCancelled: "Atualização em lote cancelada pelo usuário.",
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
            updateAllStart: "Updating headers in all eligible files...",
            updateAllDone: "Batch update completed. Modified files: {0}",
            updateAllCancelled: "Batch update cancelled by user.",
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
                    void this.processDocument(activeEditor.document);
                }
            }
        );

        const updateAllCommand: vscode.Disposable = vscode.commands.registerCommand(
            "filePathHeader.updateAllRelativePathComments",
            async () => {
                await this.updateAllHeaders();
            }
        );

        // Inscrição de eventos para monitorar a abertura e troca de documentos.
        context.subscriptions.push(
            addCommentCommand,
            updateAllCommand,
            vscode.workspace.onDidOpenTextDocument((doc: vscode.TextDocument) => { void this.processDocument(doc); }),
            vscode.window.onDidChangeActiveTextEditor((editor: vscode.TextEditor | undefined) => {
                if (editor) {
                    void this.processDocument(editor.document);
                }
            })
        );

        // Executa no arquivo já aberto ao iniciar, se houver.
        if (vscode.window.activeTextEditor) {
            void this.processDocument(vscode.window.activeTextEditor.document);
        }

        this.log(this.i18n.t('active'));
    }

    /**
     * Processa um documento para decidir se deve adicionar/atualizar o cabeçalho.
     * @param document O documento sendo editado.
     */
    private async processDocument(document: vscode.TextDocument): Promise<boolean> {
        // Ignora documentos que não são arquivos reais (ex: output, debug console, git mesh)
        if (document.uri.scheme !== 'file') {
            return false;
        }

        const docKey: string = document.uri.toString();
        if (this.processingDocs.has(docKey)) {
            return false;
        }
        this.processingDocs.add(docKey);

        const workspaceFolder: vscode.WorkspaceFolder | undefined = vscode.workspace.getWorkspaceFolder(document.uri);
        if (!workspaceFolder) {
            this.processingDocs.delete(docKey);
            return false;
        }

        // Verifica se o arquivo deve ser processado baseado nas configurações de 'includePaths'.
        if (!this.shouldProcessFile(document.fileName, workspaceFolder.uri.fsPath)) {
            this.processingDocs.delete(docKey);
            return false;
        }

        const langId: string = document.languageId;
        const commentStart: string | null = this.getCommentStart(langId);
        const commentEnd: string = this.getCommentEnd(langId);

        if (commentStart === null) {
            this.processingDocs.delete(docKey);
            return false;
        }

        this.log(this.i18n.t('checkingFile', document.fileName));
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
        let directoryPath: string = path.dirname(relativePath);
        if (separator !== path.sep) {
            relativePath = relativePath.split(path.sep).join(separator);
            directoryPath = directoryPath.split(path.sep).join(separator);
        }

        if (directoryPath === "." || directoryPath === path.sep) {
            directoryPath = "";
        }

        if (directoryPath.length > 0 && !directoryPath.endsWith(separator)) {
            directoryPath += separator;
        }

        const headerContent: string = this.buildHeaderContent(relativePath, directoryPath, workspaceFolder);
        const headerText: string = `${commentStart}${headerContent}${commentEnd}`;
        const position: HeaderPosition = config.get<HeaderPosition>("position", "header");
        const applyMode: ApplyMode = config.get<ApplyMode>("applyMode", "all");
        const headerRegex: RegExp = new RegExp(`^${this.escapeRegExp(commentStart)}.*${this.escapeRegExp(commentEnd)}$`);

        const topCandidateLines: number[] = [0, 1].filter((line: number) => line < document.lineCount);
        const bottomCandidateLines: number[] = [
            document.lineCount - 1,
            document.lineCount - 2
        ].filter((line: number) => line >= 0);

        const topHeaderLine: number | undefined = this.findHeaderLine(document, topCandidateLines, headerRegex);
        const bottomHeaderLine: number | undefined = this.findHeaderLine(document, bottomCandidateLines, headerRegex);
        const hasExistingHeader: boolean = topHeaderLine !== undefined || bottomHeaderLine !== undefined;

        if (applyMode === "missingOnly" && hasExistingHeader) {
            this.processingDocs.delete(docKey);
            return false;
        }

        const workspaceEdit: vscode.WorkspaceEdit = new vscode.WorkspaceEdit();
        let changed: boolean = false;

        if (position === "header") {
            changed = this.upsertHeaderAtTop(document, workspaceEdit, headerText, topHeaderLine);
            if (bottomHeaderLine !== undefined) {
                workspaceEdit.delete(document.uri, this.getLineDeleteRange(document, bottomHeaderLine));
                changed = true;
            }
        } else {
            changed = this.upsertHeaderAtBottom(document, workspaceEdit, headerText, bottomHeaderLine);
            if (topHeaderLine !== undefined) {
                workspaceEdit.delete(document.uri, this.getLineDeleteRange(document, topHeaderLine));
                changed = true;
            }
        }

        if (!changed) {
            this.processingDocs.delete(docKey);
            return false;
        }

        try {
            const success: boolean = await vscode.workspace.applyEdit(workspaceEdit);
            if (success) {
                this.log(this.i18n.t((topHeaderLine !== undefined || bottomHeaderLine !== undefined) ? 'headerUpdated' : 'headerAdded', document.fileName));
                return true;
            }
            return false;
        } catch (error: unknown) {
            const errorMessage: string = error instanceof Error ? error.message : String(error);
            this.log(this.i18n.t('editError', document.fileName, errorMessage));
            return false;
        } finally {
            this.processingDocs.delete(docKey);
        }
    }

    private async updateAllHeaders(): Promise<void> {
        const workspaceFolders: readonly vscode.WorkspaceFolder[] | undefined = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return;
        }

        this.log(this.i18n.t('updateAllStart'));
        let modifiedCount: number = 0;

        await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: "File Path Header",
                cancellable: true
            },
            async (progress: vscode.Progress<{ message?: string; increment?: number }>, token: vscode.CancellationToken) => {
                const uris: vscode.Uri[] = await this.collectEligibleUris(workspaceFolders);

                for (let i: number = 0; i < uris.length; i++) {
                    if (token.isCancellationRequested) {
                        this.log(this.i18n.t('updateAllCancelled'));
                        return;
                    }

                    progress.report({
                        message: `${i + 1}/${uris.length}`,
                        increment: uris.length > 0 ? (100 / uris.length) : 100
                    });

                    const document: vscode.TextDocument = await vscode.workspace.openTextDocument(uris[i]);
                    if (await this.processDocument(document)) {
                        modifiedCount++;
                    }
                }
            }
        );

        this.log(this.i18n.t('updateAllDone', String(modifiedCount)));
    }

    private async collectEligibleUris(workspaceFolders: readonly vscode.WorkspaceFolder[]): Promise<vscode.Uri[]> {
        const config: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration("filePathHeader");
        const includePaths: string[] = config.get<string[]>("includePaths", ["src"]);
        const uniqueMap: Map<string, vscode.Uri> = new Map<string, vscode.Uri>();

        for (const workspaceFolder of workspaceFolders) {
            for (const includePath of includePaths) {
                const normalizedPath: string = includePath.replace(/\\/g, "/").replace(/^\.\/+/, "");
                const pattern: string = normalizedPath.length > 0 ? `${normalizedPath}/**/*` : "**/*";
                const uris: vscode.Uri[] = await vscode.workspace.findFiles(new vscode.RelativePattern(workspaceFolder, pattern));

                for (const uri of uris) {
                    uniqueMap.set(uri.toString(), uri);
                }
            }
        }

        return [...uniqueMap.values()];
    }

    private buildHeaderContent(
        relativePath: string,
        directoryPath: string,
        workspaceFolder: vscode.WorkspaceFolder
    ): string {
        const config: vscode.WorkspaceConfiguration = vscode.workspace.getConfiguration("filePathHeader");
        const template: string = config.get<string>("headerTemplate", "{path}");
        const fileName: string = path.basename(relativePath);

        return buildHeaderContentFromTemplate(template, {
            relativePath,
            fileName,
            workspaceFolderPath: workspaceFolder.uri.fsPath,
            workspaceName: workspaceFolder.name,
            directory: directoryPath
        });
    }

    private findHeaderLine(
        document: vscode.TextDocument,
        candidateLines: number[],
        headerRegex: RegExp
    ): number | undefined {
        for (const line of candidateLines) {
            if (headerRegex.test(document.lineAt(line).text)) {
                return line;
            }
        }
        return undefined;
    }

    private upsertHeaderAtTop(
        document: vscode.TextDocument,
        workspaceEdit: vscode.WorkspaceEdit,
        headerText: string,
        topHeaderLine: number | undefined
    ): boolean {
        if (topHeaderLine !== undefined) {
            if (document.lineAt(topHeaderLine).text !== headerText) {
                workspaceEdit.replace(document.uri, document.lineAt(topHeaderLine).range, headerText);
                return true;
            }
            return false;
        }

        workspaceEdit.insert(document.uri, new vscode.Position(0, 0), headerText + "\n");
        return true;
    }

    private upsertHeaderAtBottom(
        document: vscode.TextDocument,
        workspaceEdit: vscode.WorkspaceEdit,
        headerText: string,
        bottomHeaderLine: number | undefined
    ): boolean {
        if (bottomHeaderLine !== undefined) {
            if (document.lineAt(bottomHeaderLine).text !== headerText) {
                workspaceEdit.replace(document.uri, document.lineAt(bottomHeaderLine).range, headerText);
                return true;
            }
            return false;
        }

        const insertText: string = document.getText().endsWith("\n") ? headerText : "\n" + headerText;
        const endPosition: vscode.Position = document.lineAt(document.lineCount - 1).range.end;
        workspaceEdit.insert(document.uri, endPosition, insertText);
        return true;
    }

    private getLineDeleteRange(document: vscode.TextDocument, lineIndex: number): vscode.Range {
        const line: vscode.TextLine = document.lineAt(lineIndex);

        if (line.rangeIncludingLineBreak.end.isAfter(line.range.end)) {
            return line.rangeIncludingLineBreak;
        }

        if (lineIndex > 0) {
            const previousLineEnd: vscode.Position = document.lineAt(lineIndex - 1).range.end;
            return new vscode.Range(previousLineEnd, line.range.end);
        }

        return line.range;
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
