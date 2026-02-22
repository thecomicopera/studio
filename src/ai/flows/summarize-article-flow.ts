
'use server';
/**
 * @fileOverview A flow to summarize RSS articles.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SummarizeArticleInputSchema = z.object({
  title: z.string().describe('The title of the article.'),
  content: z.string().describe('The full HTML or text content of the article.'),
});
export type SummarizeArticleInput = z.infer<typeof SummarizeArticleInputSchema>;

const SummarizeArticleOutputSchema = z.object({
  summary: z.string().describe('A concise, engaging summary of the article in 3-5 sentences.'),
  keyTakeaways: z.array(z.string()).describe('A list of 3 key points or takeaways from the article.'),
});
export type SummarizeArticleOutput = z.infer<typeof SummarizeArticleOutputSchema>;

// Helper to strip HTML tags and reduce token count
function cleanContent(html: string): string {
  if (!html) return '';
  // Simple regex to strip HTML tags
  let text = html.replace(/<[^>]+>/g, ' ');
  // Remove multiple spaces and newlines
  text = text.replace(/\s+/g, ' ').trim();
  // Truncate to a reasonable limit for Gemini Flash (approx 8k tokens safe limit for simple summary)
  return text.substring(0, 30000); 
}

const summarizePrompt = ai.definePrompt({
  name: 'summarizeArticlePrompt',
  input: { schema: SummarizeArticleInputSchema },
  output: { schema: SummarizeArticleOutputSchema },
  prompt: `You are an expert content curator for "Pocket Shelf", a quiet reading app.
  
Given the following article title and content, provide a high-quality summary and key takeaways.
The summary should be concise (3-5 sentences) and objective. 
Focus on the main arguments or facts presented.

Title: {{{title}}}
Content: {{{content}}}`,
});

export async function summarizeArticle(input: SummarizeArticleInput): Promise<SummarizeArticleOutput> {
  // Clean the content before sending it to the flow to save costs and tokens
  const cleanedInput = {
    ...input,
    content: cleanContent(input.content)
  };
  const result = await summarizeArticleFlow(cleanedInput);
  return result;
}

const summarizeArticleFlow = ai.defineFlow(
  {
    name: 'summarizeArticleFlow',
    inputSchema: SummarizeArticleInputSchema,
    outputSchema: SummarizeArticleOutputSchema,
  },
  async (input) => {
    const { output } = await summarizePrompt(input);
    if (!output) throw new Error('AI failed to generate summary');
    return output;
  }
);
