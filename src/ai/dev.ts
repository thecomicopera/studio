import { config } from 'dotenv';
config();

import '@/ai/flows/summarize-feed-item.ts';
import '@/ai/flows/extract-article-content.ts';
import '@/ai/flows/text-to-speech.ts';
