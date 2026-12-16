export interface ServiceField {
  name: string;
  label: string;
  type: 'text' | 'password' | 'textarea' | 'select' | 'checkbox' | 'model-combobox';
  helpText?: string;
  required: boolean;
  placeholder?: string;
  default?: string | number | boolean;
  options?: { value: string; label: string }[];
  description?: string;
  dependsOn?: {
    field: string;
    values: Array<string | boolean>;
  };
  validation?: {
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    custom?: (value: string) => string | undefined;
  };
}

export interface ServiceDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'ai' | 'database' | 'api' | 'storage' | 'cache' | 'webhook_auth' | 'other';
  fields: ServiceField[];
  color: string;
}

export const SMTP_PROVIDER_DEFAULTS: Record<string, { host: string; port: string; security: string; authentication: string }> = {
  custom: { host: '', port: '587', security: 'starttls', authentication: 'none' },
  google: { host: 'smtp.gmail.com', port: '587', security: 'starttls', authentication: 'oauth2' },
};

export const SERVICE_DEFINITIONS: ServiceDefinition[] = [
  {
    id: 'github',
    name: 'GitHub',
    description: 'Connect once with an access token, then select this credential in your nodes.',
    icon: 'github.svg',
    category: 'api',
    color: 'from-slate-500 to-orange-600',
    fields: [
      {
        name: 'access_token', label: 'Access Token', type: 'password', required: true,
        description: 'Personal access token with access to the required repositories. Issue creation requires Issues: Read and write.',
      },
      {
        name: 'server_url', label: 'Server URL (optional)', type: 'text', required: false,
        placeholder: 'https://github.com',
        description: 'Leave empty for GitHub.com. Private servers must be approved by your administrator.',
      },
    ],
  },
  {
    id: 'smtp',
    name: 'SMTP',
    description: 'Send email through a local or remote SMTP server',
    icon: 'smtp_mail.svg',
    category: 'api',
    color: 'from-blue-500 to-cyan-600',
    fields: [
      {
        name: 'provider', label: 'Provider', type: 'select', required: true, default: 'custom',
        options: [
          { value: 'custom', label: 'Custom SMTP' },
          { value: 'google', label: 'Google Gmail' },
        ],
        description: 'Google Gmail fills default connection settings. Host and port remain editable; Google OAuth2 requires smtp.gmail.com.',
      },
      {
        name: 'host', label: 'Host', type: 'text', required: true,
        placeholder: 'smtp.example.com or 127.0.0.1',
        description: 'Filled automatically for Google Gmail. In Docker, use the local mail server service name instead of localhost.',
      },
      {
        name: 'port', label: 'Port', type: 'text', required: true, default: '587',
        description: 'Usually 587 for STARTTLS, 465 for TLS, or 1025 for a local test server.',
        validation: { custom: (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 65535 ? undefined : 'Port must be between 1 and 65535.' },
      },
      {
        name: 'security', label: 'Connection Security', type: 'select', required: true,
        default: 'starttls',
        options: [
          { value: 'starttls', label: 'STARTTLS' },
          { value: 'tls', label: 'TLS (implicit)' },
          { value: 'none', label: 'None (local test or trusted relay)' },
        ],
        description: 'TLS certificates are verified. Google Gmail uses port 587 with STARTTLS or port 465 with TLS.',
      },
      {
        name: 'authentication', label: 'Authentication', type: 'select', required: true, default: 'none',
        options: [
          { value: 'none', label: 'None' },
          { value: 'password', label: 'Username / Password' },
          { value: 'oauth2', label: 'OAuth2' },
        ],
        description: 'Google supports OAuth2 or an app password. Custom SMTP supports username/password or no authentication.',
      },
      {
        name: 'username', label: 'Username / Account Email', type: 'text', required: true,
        dependsOn: { field: 'authentication', values: ['password', 'oauth2'] },
        description: 'For Google Gmail, enter the full email address of the account authorized to send mail.',
      },
      {
        name: 'password', label: 'Password / App Password', type: 'password', required: true,
        dependsOn: { field: 'authentication', values: ['password'] },
        description: 'Account or app password. Authentication requires STARTTLS or TLS.',
      },
      {
        name: 'client_id', label: 'OAuth Client ID', type: 'text', required: true,
        dependsOn: { field: 'authentication', values: ['oauth2'] },
        description: 'Client ID of your Google Cloud web application.',
      },
      {
        name: 'client_secret', label: 'OAuth Client Secret', type: 'password', required: true,
        dependsOn: { field: 'authentication', values: ['oauth2'] },
        description: 'Client secret belonging to the OAuth application.',
      },
      {
        name: 'refresh_token', label: 'OAuth Refresh Token', type: 'password', required: true,
        dependsOn: { field: 'authentication', values: ['oauth2'] },
        description: 'Authorize Google with https://mail.google.com/. Obtain the refresh token using your OAuth application before saving this credential.',
      },
    ],
  },
  {
    id: 'decision_model',
    name: 'Decision Model',
    description: 'Connect to a structured decision endpoint.',
    icon: 'decision.svg',
    category: 'ai',
    color: 'from-blue-500 to-cyan-600',
    fields: [
      {
        name: 'endpoint_type', label: 'Endpoint', type: 'select', required: true,
        default: 'custom',
        options: [
          { value: 'custom', label: 'Custom endpoint' },
          { value: '/v1/systemone', label: '/v1/systemone' },
          { value: '/api/alpha/decisions', label: '/api/alpha/decisions' },
        ],
        description: 'Custom endpoint uses Base URL exactly as entered. A preset appends its endpoint path.',
      },
      {
        name: 'base_url', label: 'Base URL', type: 'text', required: true,
        placeholder: 'https://your-server.example/your-decision-endpoint',
        description: 'For Custom endpoint, enter the complete request URL. For a preset, enter the server address or full endpoint URL.',
      },
      {
        name: 'api_key', label: 'API Key', type: 'password', required: false,
        placeholder: 'Optional if your server does not require authentication',
        description: 'Bearer token, if required by your server.',
      },
      {
        name: 'model_name', label: 'Model', type: 'model-combobox', required: true,
        placeholder: 'Select or type a decision model',
        description: 'Enter a model ID for a custom endpoint. Preset endpoints can also load available models.',
      },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'OpenAI API credentials for GPT models, embeddings, and more',
    icon: 'openai.svg',
    category: 'ai',
    color: 'from-green-500 to-emerald-600',
    fields: [
      {
        name: 'api_key',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'sk-...',
        description: 'Your OpenAI API key from https://platform.openai.com/api-keys',
        validation: {
          minLength: 20,
          custom: (value: string) => {
            if (value.length < 20) {
              return 'API key must be at least 20 characters long';
            }
            return undefined;
          }
        }
      },
      {
        name: 'model_name',
        label: 'Model',
        type: 'model-combobox',
        required: true,
        placeholder: 'Select or type a model',
        description: 'Models are loaded from OpenAI after you enter your API key. Use the arrow keys to move through the list.'
      }
    ]
  },
  {
    id: 'openai_compatible',
    name: 'OpenAI Compatible',
    description: 'Connect to any OpenAI-API compatible service like OpenRouter, vLLM, DeepSeek, or LM Studio.',
    icon: 'openai.svg',
    category: 'ai',
    color: 'from-gray-500 to-slate-600',
    fields: [
      {
        name: 'base_url',
        label: 'Base URL',
        type: 'text',
        required: true,
        placeholder: 'e.g. https://openrouter.ai/api/v1',
        description: 'The endpoint URL for the compatible service'
      },
      {
        name: 'api_key',
        label: 'API Key',
        type: 'password',
        required: false,
        placeholder: 'Optional for local endpoints (Ollama, LM Studio, etc.)',
        description: 'The authentication key for the compatible service (leave empty if not required)'
      },
      {
        name: 'model_name',
        label: 'Model',
        type: 'model-combobox',
        required: true,
        placeholder: 'Select or type a model',
        description: 'Models are loaded from your provider when Base URL is set. Use the arrow keys to move through the list.'
      },
      {
        name: 'skip_ssl_verify',
        label: 'Skip SSL Certificate Verification',
        type: 'checkbox',
        required: false,
        default: '',
        description: 'Enable this when connecting to servers with self-signed certificates (e.g. internal/local deployments)'
      }
    ]
  },
  {
    id: 'cohere',
    name: 'Cohere',
    description: 'Cohere AI API credentials for embeddings and reranking',
    icon: 'cohere.svg',
    category: 'ai',
    color: 'from-blue-500 to-cyan-600',
    fields: [
      {
        name: 'api_key',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: '...',
        description: 'Your Cohere API key from https://dashboard.cohere.ai/',
        validation: {
          minLength: 20
        }
      }
    ]
  },
  {
    id: 'postgresql_vectorstore',
    name: 'Postgres',
    description: 'PostgreSQL database with vector extension for storing embeddings and retrieving',
    icon: 'postgresql_vectorstore.svg',
    category: 'database',
    color: 'from-indigo-500 to-purple-600',
    fields: [
      {
        name: 'host',
        label: 'Host',
        type: 'text',
        required: true,
        placeholder: 'localhost',
        description: 'PostgreSQL server hostname or IP address'
      },
      {
        name: 'port',
        label: 'Port',
        type: 'text',
        required: true,
        placeholder: '5432',
        description: 'PostgreSQL server port'
      },
      {
        name: 'database',
        label: 'Database Name',
        type: 'text',
        required: true,
        placeholder: 'vectorstore',
        description: 'Name of the database to connect to'
      },
      {
        name: 'username',
        label: 'Username',
        type: 'text',
        required: true,
        placeholder: 'postgres',
        description: 'Database username'
      },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        required: true,
        placeholder: '••••••••',
        description: 'Database password'
      }
    ]
  },

  {
    id: 'mongodb',
    name: 'MongoDB',
    description: 'Connect to MongoDB for bounded document read and write operations',
    icon: 'mongodb.svg',
    category: 'database',
    color: 'from-green-500 to-emerald-600',
    fields: [
      {
        name: 'configuration_type',
        label: 'Configuration Type',
        type: 'select',
        required: true,
        default: 'values',
        options: [
          { value: 'values', label: 'Separate Fields' },
          { value: 'connection_string', label: 'Connection String' }
        ],
        description: 'Enter the connection details field by field, or paste a connection string'
      },
      {
        name: 'connection_string',
        label: 'Connection String',
        type: 'password',
        required: false,
        placeholder: 'mongodb+srv://user:password@cluster.mongodb.net',
        description: 'Paste the string your provider gave you. Atlas uses the mongodb+srv scheme.',
        dependsOn: {
          field: 'configuration_type',
          values: ['connection_string']
        }
      },
      {
        name: 'host',
        label: 'Host',
        type: 'text',
        required: false,
        default: 'localhost',
        placeholder: 'localhost',
        description: 'MongoDB server hostname or IP address',
        dependsOn: {
          field: 'configuration_type',
          values: ['values']
        }
      },
      {
        name: 'port',
        label: 'Port',
        type: 'text',
        required: false,
        default: '27017',
        placeholder: '27017',
        description: 'MongoDB server port',
        dependsOn: {
          field: 'configuration_type',
          values: ['values']
        }
      },
      {
        name: 'username',
        label: 'Username',
        type: 'text',
        required: false,
        placeholder: 'mongo',
        description: 'Username for authentication',
        dependsOn: {
          field: 'configuration_type',
          values: ['values']
        }
      },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        required: false,
        placeholder: '••••••••',
        description: 'Password for authentication',
        dependsOn: {
          field: 'configuration_type',
          values: ['values']
        }
      },
      {
        name: 'auth_source',
        label: 'Authentication Database',
        type: 'text',
        required: false,
        placeholder: 'admin',
        description: 'Database that holds the user account. Usually admin.',
        dependsOn: {
          field: 'configuration_type',
          values: ['values']
        }
      },
      {
        name: 'database',
        label: 'Database Name',
        type: 'text',
        required: true,
        placeholder: 'mydatabase',
        description: 'Name of the database to work in'
      }
    ]
  },
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Read, send, and organize mail with a Google OAuth2 credential',
    icon: 'gmail.svg',
    category: 'api',
    color: 'from-red-600 to-red-800',
    fields: [
      {
        name: 'client_id',
        label: 'OAuth Client ID',
        type: 'text',
        required: true,
        placeholder: '...apps.googleusercontent.com',
        description: 'Client ID from the Google Cloud OAuth 2.0 application'
      },
      {
        name: 'client_secret',
        label: 'OAuth Client Secret',
        type: 'password',
        required: true,
        description: 'Client Secret belonging to the OAuth Client ID'
      },
      {
        name: 'refresh_token',
        label: 'Refresh Token',
        type: 'password',
        required: true,
        description: 'Offline refresh token authorized with the Gmail modify scope'
      }
    ]
  },
  {
    id: 'tavily_search',
    name: 'Tavily Search',
    description: 'Tavily AI search API for web search capabilities',
    icon: 'tavily-nonbrand.svg',
    category: 'api',
    color: 'from-yellow-500 to-orange-600',
    fields: [
      {
        name: 'api_key',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'tvly-...',
        description: 'Your Tavily API key from https://tavily.com/',
        validation: {
          minLength: 20
        }
      }
    ]
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    description: 'Connect to a SQLite database file for workflow query and row operations',
    icon: 'sqlite.svg',
    category: 'database',
    color: 'from-sky-600 to-cyan-800',
    fields: [
      {
        name: 'database_path',
        label: 'Database Path',
        type: 'text',
        required: true,
        placeholder: '/data/app.sqlite',
        description: 'Absolute path to the SQLite database file on the backend host'
      },
      {
        name: 'timeout_ms',
        label: 'Connection Timeout (ms)',
        type: 'text',
        required: false,
        default: '30000',
        description: 'Maximum time SQLite waits for a locked database'
      },
      {
        name: 'read_only',
        label: 'Read Only',
        type: 'checkbox',
        required: false,
        default: false,
        description: 'Open the database in read-only mode as an additional safety guard'
      },
      {
        name: 'create_if_missing',
        label: 'Create if Missing',
        type: 'checkbox',
        required: false,
        default: false,
        description: 'Create the database file when it does not exist; the parent directory must already exist'
      }
    ]
  },
  {
    id: 'google_sheets',
    name: 'Google Sheets',
    description: 'Connect with OAuth2 or a Google service account',
    icon: 'google-sheets.svg',
    category: 'api',
    color: 'from-green-600 to-emerald-800',
    fields: [
      {
        name: 'authentication',
        label: 'Authentication',
        type: 'select',
        required: true,
        default: 'oauth2',
        options: [
          { value: 'oauth2', label: 'OAuth2' },
          { value: 'service_account', label: 'Service Account' }
        ]
      },
      {
        name: 'client_id',
        label: 'OAuth Client ID',
        type: 'text',
        required: true,
        placeholder: '...apps.googleusercontent.com',
        description: 'Client ID from a Google Cloud OAuth 2.0 application',
        dependsOn: { field: 'authentication', values: ['oauth2'] }
      },
      {
        name: 'client_secret',
        label: 'OAuth Client Secret',
        type: 'password',
        required: true,
        dependsOn: { field: 'authentication', values: ['oauth2'] }
      },
      {
        name: 'refresh_token',
        label: 'Refresh Token',
        type: 'password',
        required: true,
        description: 'Offline refresh token authorized for Google Sheets',
        dependsOn: { field: 'authentication', values: ['oauth2'] }
      },
      {
        name: 'project_id',
        label: 'Project ID',
        type: 'text',
        required: false,
        dependsOn: { field: 'authentication', values: ['service_account'] }
      },
      {
        name: 'service_account_email',
        label: 'Service Account Email',
        type: 'text',
        required: true,
        placeholder: 'service-account@project.iam.gserviceaccount.com',
        dependsOn: { field: 'authentication', values: ['service_account'] }
      },
      {
        name: 'private_key',
        label: 'Private Key',
        type: 'textarea',
        required: true,
        placeholder: '-----BEGIN PRIVATE KEY-----',
        dependsOn: { field: 'authentication', values: ['service_account'] }
      },
      {
        name: 'delegated_user',
        label: 'Delegated User',
        type: 'text',
        required: false,
        placeholder: 'user@example.com',
        description: 'Optional Google Workspace user for domain-wide delegation',
        dependsOn: { field: 'authentication', values: ['service_account'] }
      },
      {
        name: 'custom_scopes',
        label: 'Custom Scopes',
        type: 'checkbox',
        required: false,
        default: false,
        description: 'Override the default Sheets and Drive File scopes'
      },
      {
        name: 'enabled_scopes',
        label: 'Enabled Scopes',
        type: 'textarea',
        required: true,
        default: 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.file',
        description: 'Space- or comma-separated Google OAuth scopes',
        dependsOn: { field: 'custom_scopes', values: [true] }
      }
    ]
  },
  {
    id: 'mcp',
    name: 'MCP Server',
    description: 'Authentication for MCP Client and MCP Client Tool nodes',
    icon: 'mcp.svg',
    category: 'api',
    color: 'from-teal-500 to-cyan-600',
    fields: [
      { name: 'authentication', label: 'Authentication', type: 'select', required: true, default: 'bearerAuth', options: [
        { value: 'bearerAuth', label: 'Bearer Auth' },
        { value: 'headerAuth', label: 'Header Auth' },
        { value: 'multipleHeadersAuth', label: 'Multiple Headers Auth' },
        { value: 'mcpOAuth2Api', label: 'MCP OAuth2 Access Token' },
      ] },
      { name: 'token', label: 'Bearer Token', type: 'password', required: true,
        dependsOn: { field: 'authentication', values: ['bearerAuth'] } },
      { name: 'header_name', label: 'Header Name', type: 'text', required: true,
        dependsOn: { field: 'authentication', values: ['headerAuth'] } },
      { name: 'header_value', label: 'Header Value', type: 'password', required: true,
        dependsOn: { field: 'authentication', values: ['headerAuth'] } },
      { name: 'headers_json', label: 'Headers (JSON)', type: 'textarea', required: true,
        placeholder: '{"X-API-Key":"secret"}',
        dependsOn: { field: 'authentication', values: ['multipleHeadersAuth'] } },
      { name: 'access_token', label: 'OAuth2 Access Token', type: 'password', required: true,
        description: 'Use a token obtained from your MCP server authorization flow.',
        dependsOn: { field: 'authentication', values: ['mcpOAuth2Api'] } },
      { name: 'allowed_domains', label: 'Allowed Domains', type: 'text', required: false,
        placeholder: 'mcp.example.com, internal.example.com',
        description: 'Optional comma-separated endpoint hosts this credential can authenticate.' },
      { name: 'test_endpoint_url', label: 'Default MCP Endpoint URL', type: 'text', required: false,
        placeholder: 'https://my-mcp-server.ai/mcp',
        description: 'Used by Test Connection and prefilled in MCP nodes. Each node can override it.' },
      { name: 'test_transport', label: 'Default Server Transport', type: 'select', required: false,
        default: 'httpStreamable', options: [
          { value: 'httpStreamable', label: 'HTTP Streamable' },
          { value: 'sse', label: 'Server Sent Events' },
        ], description: 'Used by Test Connection and prefilled in MCP nodes. Each node can override it.' },
    ],
  },
  {
    id: 'basic_auth',
    name: 'Basic Auth',
    description: 'Basic authentication credentials for webhook endpoints (username and password)',
    icon: 'globe.svg',
    category: 'webhook_auth',
    color: 'from-blue-500 to-indigo-600',
    fields: [
      {
        name: 'username',
        label: 'Username',
        type: 'text',
        required: true,
        placeholder: 'your_username',
        description: 'Username for Basic Authentication'
      },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        required: true,
        placeholder: '••••••••',
        description: 'Password for Basic Authentication'
      }
    ]
  },
  {
    id: 'header_auth',
    name: 'Header Auth',
    description: 'Header-based authentication credentials for webhook endpoints',
    icon: 'globe.svg',
    category: 'webhook_auth',
    color: 'from-purple-500 to-pink-600',
    fields: [
      {
        name: 'header_name',
        label: 'Header Name',
        type: 'text',
        required: true,
        placeholder: 'Authorization',
        default: 'Authorization',
        description: 'Name of the HTTP header to validate on incoming webhook requests'
      },
      {
        name: 'header_value',
        label: 'Header Value',
        type: 'password',
        required: true,
        placeholder: 'your-secret-header-value',
        description: 'The secret value that must match the custom header in webhook requests'
      }
    ]
  },
  {
    id: 'kafka',
    name: 'Kafka',
    description: 'Apache Kafka connection credentials for producing and consuming messages',
    icon: 'kafka-credentials.svg',
    category: 'api',
    color: 'from-green-500 to-emerald-600',
    fields: [
      {
        name: 'client_id',
        label: 'Client ID',
        type: 'text',
        required: true,
        placeholder: 'my-kafka-client',
        description: 'A unique identifier for this Kafka client'
      },
      {
        name: 'brokers',
        label: 'Brokers',
        type: 'text',
        required: true,
        placeholder: 'localhost:9092',
        description: 'Comma-separated list of Kafka broker addresses (e.g. host1:9092,host2:9092)'
      },
      {
        name: 'security_protocol',
        label: 'Security Protocol',
        type: 'select',
        required: false,
        default: 'PLAINTEXT',
        options: [
          { value: 'PLAINTEXT', label: 'PLAINTEXT' },
          { value: 'SASL_PLAINTEXT', label: 'SASL_PLAINTEXT' },
          { value: 'SASL_SSL', label: 'SASL_SSL' },
          { value: 'SSL', label: 'SSL' }
        ],
        description: 'Protocol used to communicate with brokers'
      },
      {
        name: 'sasl_mechanism',
        label: 'SASL Mechanism',
        type: 'select',
        required: false,
        default: 'PLAIN',
        options: [
          { value: 'PLAIN', label: 'PLAIN' },
          { value: 'SCRAM-SHA-256', label: 'SCRAM-SHA-256' },
          { value: 'SCRAM-SHA-512', label: 'SCRAM-SHA-512' }
        ],
        description: 'SASL mechanism to use for authentication',
        dependsOn: {
          field: 'security_protocol',
          values: ['SASL_PLAINTEXT', 'SASL_SSL']
        }
      },
      {
        name: 'sasl_username',
        label: 'SASL Username',
        type: 'text',
        required: false,
        placeholder: 'your-username',
        description: 'Username for SASL authentication',
        dependsOn: {
          field: 'security_protocol',
          values: ['SASL_PLAINTEXT', 'SASL_SSL']
        }
      },
      {
        name: 'sasl_password',
        label: 'SASL Password',
        type: 'password',
        required: false,
        placeholder: '••••••••',
        description: 'Password for SASL authentication',
        dependsOn: {
          field: 'security_protocol',
          values: ['SASL_PLAINTEXT', 'SASL_SSL']
        }
      },
      {
        name: 'ssl_cafile',
        label: 'SSL CA Certificate Path',
        type: 'text',
        required: false,
        placeholder: '/path/to/ca-cert.pem',
        description: 'File path to the CA certificate for SSL verification',
        dependsOn: {
          field: 'security_protocol',
          values: ['SSL', 'SASL_SSL']
        }
      }
    ]
  },
  {
    id: 'minio',
    name: 'MinIO / S3 Storage',
    description: 'S3-compatible object storage credentials for MinIO or AWS S3',
    icon: 'minio-credentials.svg',
    category: 'storage',
    color: 'from-blue-600 to-indigo-700',
    fields: [
      {
        name: 'endpoint',
        label: 'Endpoint URL',
        type: 'text',
        required: true,
        placeholder: 'e.g. localhost:9000 or s3.amazonaws.com',
        helpText: 'The host and port for your MinIO/S3 instance (without http/https)'
      },
      {
        name: 'access_key',
        label: 'Access Key',
        type: 'text',
        required: true,
        placeholder: 'e.g. minioadmin',
        helpText: 'The access key ID for your MinIO/S3 storage'
      },
      {
        name: 'secret_key',
        label: 'Secret Key',
        type: 'password',
        required: true,
        placeholder: 'e.g. minioadmin',
        helpText: 'The secret access key for your MinIO/S3 storage'
      },
      {
        name: 'use_ssl',
        label: 'Use SSL (HTTPS)',
        type: 'checkbox',
        required: false,
        default: false,
        helpText: 'Toggle on if your endpoint requires HTTPS'
      }
    ]
  },
  {
    id: 'mysql',
    name: 'MySQL',
    description: 'Connect to a MySQL database for workflow query and row operations',
    icon: 'mysql-credentials.svg',
    category: 'database',
    color: 'from-cyan-600 to-blue-700',
    fields: [
      {
        name: 'host',
        label: 'Host',
        type: 'text',
        required: true,
        default: 'localhost',
        placeholder: 'localhost',
        description: 'MySQL server hostname or IP address'
      },
      {
        name: 'port',
        label: 'Port',
        type: 'text',
        required: true,
        default: '3306',
        placeholder: '3306',
        description: 'MySQL TCP port'
      },
      {
        name: 'database',
        label: 'Database',
        type: 'text',
        required: true,
        placeholder: 'kai',
        description: 'Default database used by the connection'
      },
      {
        name: 'username',
        label: 'User',
        type: 'text',
        required: true,
        placeholder: 'kai',
        description: 'MySQL account username'
      },
      {
        name: 'password',
        label: 'Password',
        type: 'password',
        required: false,
        placeholder: '••••••••',
        description: 'MySQL account password'
      },
      {
        name: 'connect_timeout',
        label: 'Connect Timeout (ms)',
        type: 'text',
        required: false,
        default: '10000',
        description: 'Maximum time allowed for the initial connection'
      },
      {
        name: 'ssl',
        label: 'SSL',
        type: 'checkbox',
        required: false,
        default: false,
        description: 'Encrypt the MySQL connection with TLS'
      },
      {
        name: 'ca_certificate',
        label: 'CA Certificate',
        type: 'textarea',
        required: false,
        dependsOn: { field: 'ssl', values: [true] },
        description: 'Optional PEM certificate authority'
      },
      {
        name: 'client_certificate',
        label: 'Client Certificate',
        type: 'textarea',
        required: false,
        dependsOn: { field: 'ssl', values: [true] },
        description: 'Optional PEM client certificate'
      },
      {
        name: 'client_private_key',
        label: 'Client Private Key',
        type: 'textarea',
        required: false,
        dependsOn: { field: 'ssl', values: [true] },
        description: 'Optional PEM client private key'
      }
    ]
  }
];

export const getServiceDefinition = (serviceId: string): ServiceDefinition | undefined => {
  return SERVICE_DEFINITIONS.find(service => service.id === serviceId);
};

export const getServicesByCategory = () => {
  const grouped = SERVICE_DEFINITIONS.reduce((acc, service) => {
    if (!acc[service.category]) {
      acc[service.category] = [];
    }
    acc[service.category].push(service);
    return acc;
  }, {} as Record<string, ServiceDefinition[]>);

  return grouped;
};

export const getCategoryLabel = (category: string): string => {
  const labels: Record<string, string> = {
    ai: 'AI Services',
    database: 'Databases',
    api: 'APIs',
    storage: 'Storage',
    cache: 'Cache',
    webhook_auth: 'Webhook Auths',
    other: 'Other'
  };
  return labels[category] || category;
};
