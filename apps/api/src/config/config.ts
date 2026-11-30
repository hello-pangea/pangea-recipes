import { parseConfig, type Env } from './parse-config.ts';

export type { Env } from './parse-config.ts';
export { isProviderConfigured, parseConfig } from './parse-config.ts';

export const config: Env = parseConfig(process.env);

export const enablePrettyLogs = process.env.NODE_ENV !== 'production';
