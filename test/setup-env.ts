// src/config/env.ts refuses to load with empty variables; give tests harmless values.
const defaults: Record<string, string> = {
    NODE_ENV: 'test',
    SAIA_API_HOST: 'https://saia.test/api/v2',
    SAIA_API_KEY: 'test-key',
    SUPABASE_URL: 'https://supabase.test',
    SUPABASE_PUBLISHABLE_KEY: 'test',
    SUPABASE_SECRET_KEY: 'test',
    AIRWALLEX_CLIENT_ID: 'test',
    AIRWALLEX_API_KEY: 'test',
    AIRWALLEX_WEBHOOK_SECRET: 'test',
    DATABASE_HOST: 'localhost',
    DATABASE_PORT: '5432',
    DATABASE_USER: 'test',
    DATABASE_PASSWORD: 'test',
    DATABASE_NAME: 'test',
    MOCK_3DLOOK: 'false',
    APP_TOKEN: 'test',
}
for (const [k, v] of Object.entries(defaults)) process.env[k] ??= v
