import OpenAI from 'openai';
import { config } from '#/config/config.ts';
import { createUnconfiguredProvider } from '#/lib/unconfigured-provider.ts';

export const openAi = config.OPENAI_API_KEY
  ? new OpenAI({ apiKey: config.OPENAI_API_KEY })
  : createUnconfiguredProvider('Recipe import (OpenAI)', 'OPENAI_API_KEY');
