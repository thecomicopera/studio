// Summarizes the title and description of a feed item using AI.
//
// - summarizeFeedItem - A function that takes feed item title and description as input and returns a summary.
// - SummarizeFeedItemInput - The input type for the summarizeFeedItem function.
// - SummarizeFeedItemOutput - The return type for the summarizeFeedItem function.

'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeFeedItemInputSchema = z.object({
  title: z.string().describe('The title of the feed item.'),
  description: z.string().describe('The description of the feed item.'),
  userPreferences: z.string().optional().describe('The user\u2019s content preferences.'),
});

export type SummarizeFeedItemInput = z.infer<typeof SummarizeFeedItemInputSchema>;

const SummarizeFeedItemOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the feed item.'),
});

export type SummarizeFeedItemOutput = z.infer<typeof SummarizeFeedItemOutputSchema>;

export async function summarizeFeedItem(input: SummarizeFeedItemInput): Promise<SummarizeFeedItemOutput> {
  return summarizeFeedItemFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeFeedItemPrompt',
  input: {
    schema: SummarizeFeedItemInputSchema,
  },
  output: {
    schema: SummarizeFeedItemOutputSchema,
  },
  prompt: `Summarize the following feed item based on its title and description.\n\nTitle: {{{title}}}\nDescription: {{{description}}}\n\n{% if userPreferences %}Consider the user's content preferences: {{{userPreferences}}}{% endif %}\n\nSummary:`,
});

const summarizeFeedItemFlow = ai.defineFlow(
  {
    name: 'summarizeFeedItemFlow',
    inputSchema: SummarizeFeedItemInputSchema,
    outputSchema: SummarizeFeedItemOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
