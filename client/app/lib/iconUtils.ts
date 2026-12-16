/**
 * Centralized utility functions for resolving icon paths.
 * This module handles the complexity of icon path resolution,
 * ensuring all icons correctly include the BASE_PATH prefix.
 */

/**
 * Resolves an icon path to an absolute URL with BASE_PATH.
 * Handles various path formats: relative, absolute, and full URLs.
 * 
 * @param iconPath - The icon path to resolve (e.g., "icons/openai.svg")
 * @returns The resolved path with BASE_PATH prefix, or undefined if no path
 */
export function resolveIconPath(iconPath: string | undefined | null): string | undefined {
    if (!iconPath) return undefined;

    const basePath = window.VITE_BASE_PATH || "";

    // Already absolute URL (http:// or https://)
    if (iconPath.startsWith("http://") || iconPath.startsWith("https://")) {
        return iconPath;
    }

    // Already has base path prefix
    if (basePath && iconPath.startsWith(basePath + "/")) {
        return iconPath;
    }
    if (basePath && iconPath.startsWith(basePath) && iconPath.charAt(basePath.length) === "/") {
        return iconPath;
    }

    // Relative path without leading slash (most common case: "icons/openai.svg")
    if (!iconPath.startsWith("/")) {
        // If basePath is "/" or ends with "/", don't add another slash
        if (basePath === "/" || basePath.endsWith("/")) {
            return `${basePath}${iconPath}`;
        }
        return `${basePath}/${iconPath}`;
    }

    // Absolute path without base path (e.g., "/icons/openai.svg")
    // If basePath is present (and not just "/"), prepend it
    if (basePath && basePath !== "/") {
        // If basePath ends with / and iconPath starts with /, remove one
        if (basePath.endsWith("/")) {
            return `${basePath.slice(0, -1)}${iconPath}`;
        }
        return `${basePath}${iconPath}`;
    }
    return iconPath;
}

/**
 * Gets the full icon path for a known node type.
 * Uses lazy evaluation to ensure BASE_PATH is read at call time, not module load time.
 * 
 * @param nodeType - The node type identifier (e.g., "OpenAIChat", "StartNode")
 * @returns The full resolved icon path
 */
export function getNodeTypeIconPath(nodeType: string): string {
    const relativePaths: Record<string, string> = {
        // Flow Control
        StartNode: "icons/rocket.svg",
        start: "icons/rocket.svg",
        TimerStart: "icons/clock.svg",
        EndNode: "icons/flag.svg",
        ConditionalChain: "icons/git-compare.svg",
        RouterChain: "icons/git-branch.svg",

        // AI & Embedding
        Agent: "icons/bot.svg",
        AgentTeam: "icons/users-round.svg",
        AgentTool: "icons/bot.svg",
        CohereEmbeddings: "icons/cohere.svg",
        OpenAIEmbedder: "icons/openai.svg",

        // Memory
        BufferMemory: "icons/database.svg",

        // Documents & Data
        TextDataLoader: "icons/file-text.svg",
        DocumentLoader: "icons/file-input.svg",
        ChunkSplitter: "icons/scissors.svg",
        StringInputNode: "icons/type.svg",
        PGVectorStore: "icons/postgresql_vectorstore.svg",
        VectorStoreOrchestrator: "icons/postgresql_vectorstore.svg",
        IntelligentVectorStore: "icons/postgresql_vectorstore.svg",
        PostgresNode: "icons/postgresql_vectorstore.svg",
        PostgresTool: "icons/postgresql_vectorstore.svg",
        MongoNode: "icons/mongodb.svg",
        MongoTool: "icons/mongodb.svg",
        GmailNode: "icons/gmail.svg",
        SmtpNode: "icons/smtp_mail.svg",
        MarkItDownTool: "icons/markitdown.svg",
        MySQLNode: "icons/mysql.svg",
        MySQLTool: "icons/mysql.svg",
        SQLiteNode: "icons/sqlite.svg",
        SQLiteTool: "icons/sqlite.svg",

        // Web & APIs
        GitHub: "icons/github.svg",
        GitHubTool: "icons/github.svg",
        TavilySearch: "icons/tavily-nonbrand.svg",
        ScraplingTool: "icons/scrapling.svg",
        WebScraper: "icons/pickaxe.svg",
        HttpRequest: "icons/globe.svg",
        McpClient: "icons/mcp.svg",
        McpClientTool: "icons/mcp.svg",
        WebhookTrigger: "icons/webhook.svg",
        ErrorTrigger: "icons/error_trigger.svg",
        ErrorTriggerNode: "icons/error_trigger.svg",
        RespondToWebhook: "icons/webhook.svg",
        KafkaConsumer: "icons/kafka.svg",
        KafkaProducer: "icons/kafka.svg",
        GoogleSheets: "icons/google-sheets.svg",

        // RAG & QA
        RetrievalQA: "icons/book-open.svg",
        Reranker: "icons/cohere.svg",
        CohereRerankerProvider: "icons/cohere.svg",
        RetrieverProvider: "icons/file-stack.svg",
        RetrieverNode: "icons/search.svg",
        OpenAIEmbeddingsProvider: "icons/openai.svg",

        // LLM Providers
        OpenAICompatibleNode: "icons/openai.svg",
        OpenAIChat: "icons/openai.svg",
        OpenAIEmbeddings: "icons/openai.svg",
        DecisionModelNode: "icons/decision.svg",

        // Processing Nodes
        CodeNode: "icons/code.svg",
        ConditionNode: "icons/condition.svg",


        // Security Nodes
        LLMRedTeam: "icons/red_teaming_menu.svg",
        AgenticRedTeam: "icons/redteaming_agentic_menu.svg",
        CustomRedTeam: "icons/redteaming_custom_menu.svg",
        LLMModelScanner: "icons/llm_model_scanner.svg",
        LLMModelScannerTool: "icons/llm_model_scanner.svg",

        // Decorative Nodes
        StickyNoteNode: "icons/sticky_note.svg",
        JsonParserNode: "icons/parser.svg",
        CryptographyNode: "icons/cryptography.svg",
    };

    const relativePath = relativePaths[nodeType];
    if (!relativePath) {
        return ""; // Return empty for unknown types, let caller decide fallback
    }

    return resolveIconPath(relativePath)!;
}

/**
 * Checks if a node type has a registered icon.
 */
export function hasNodeTypeIcon(nodeType: string): boolean {
    return !!getNodeTypeIconPath(nodeType);
}
