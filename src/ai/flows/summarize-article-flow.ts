
'use server';

/**
 * @fileOverview A flow for summarizing research articles for the Study Assistant.
 *
 * - summarizeArticle - A function that generates a concise summary of an article.
 * - SummarizeArticleInput - Input schema for the summarization process.
 * - SummarizeArticleOutput - Output schema containing the summary and key insights.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SummarizeArticleInputSchema = z.object({
  title: z.string().describe('The title of the article.'),
  content: z.string().describe('The full text content or description of the article.'),
});
export type SummarizeArticleInput = z.infer<typeof SummarizeArticleInputSchema>;

const SummarizeArticleOutputSchema = z.object({
  summary: z.string().describe('A concise 2-3 sentence summary of the article.'),
  keyInsights: z.array(z.string()).describe('A list of 3-5 key takeaways or insights from the content.'),
  suggestedTags: z.array(z.string()).describe('Suggested research tags based on the content.'),
});
export type SummarizeArticleOutput = z.infer<typeof SummarizeArticleOutputSchema>;

const summarizePrompt = ai.definePrompt({
  name: 'summarizeArticlePrompt',
  input: { schema: SummarizeArticleInputSchema },
  output: { schema: SummarizeArticleOutputSchema },
  prompt: `You are an expert research assistant. Your task is to provide concise, high-signal summaries of technical articles, research papers, and blog posts to help researchers quickly synthesize information.

Please summarize the following article and extract key insights.

Title: {{{title}}}
Content: {{{content}}}`,
});

export async function summarizeArticle(input: SummarizeArticleInput): Promise<SummarizeArticleOutput> {
  return summarizeArticleFlow(input);
}

const summarizeArticleFlow = ai.defineFlow(
  {
    name: 'summarizeArticleFlow',
    inputSchema: SummarizeArticleInputSchema,
    outputSchema: SummarizeArticleOutputSchema,
  },
  async (input) => {
    const { output } = await summarizePrompt(input);
    if (!output) {
      throw new Error('Failed to generate summary.');
    }
    return output;
  }
);
