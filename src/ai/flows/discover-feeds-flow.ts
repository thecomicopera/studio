'use server';
/**
 * @fileOverview An AI flow for discovering new RSS feeds based on a topic.
 *
 * - discoverFeeds - A function that finds relevant feeds.
 * - DiscoverFeedsInput - The input type for the discoverFeeds function.
 * - DiscoverFeedsOutput - The return type for the discoverFeeds function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const DiscoverFeedsInputSchema = z.object({
  topic: z.string().describe('The topic the user is interested in.'),
});
export type DiscoverFeedsInput = z.infer<typeof DiscoverFeedsInputSchema>;

const FeedSuggestionSchema = z.object({
    url: z.string().url().describe('The full RSS feed URL for the suggestion.'),
    title: z.string().describe('The name or title of the publication or podcast.'),
    description: z.string().describe('A brief, one-sentence description of what the feed is about.'),
});

const DiscoverFeedsOutputSchema = z.object({
  suggestions: z
    .array(FeedSuggestionSchema)
    .describe('A list of suggested RSS feeds relevant to the user\'s topic.'),
});
export type DiscoverFeedsOutput = z.infer<typeof DiscoverFeedsOutputSchema>;

export async function discoverFeeds(
  input: DiscoverFeedsInput
): Promise<DiscoverFeedsOutput> {
  return await discoverFeedsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'discoverFeedsPrompt',
  input: { schema: DiscoverFeedsInputSchema },
  output: { schema: DiscoverFeedsOutputSchema },
  prompt: `
    You are an expert at finding high-quality, niche content on the internet.
    A user wants to discover new RSS feeds (for blogs, podcasts, or video channels) related to a specific topic.

    Your task is to find up to 5 diverse and high-quality RSS feeds for the given topic.
    For each feed, you must provide:
    1. The direct URL to the RSS or Atom feed (e.g., https://example.com/feed.xml). Do not provide website URLs.
    2. The title of the publication or podcast.
    3. A concise, one-sentence description of the content.

    Prioritize feeds that are well-maintained and have recent content.
    Do not suggest feeds that are no longer active.

    User's Topic: {{{topic}}}
  `,
});

const discoverFeedsFlow = ai.defineFlow(
  {
    name: 'discoverFeedsFlow',
    inputSchema: DiscoverFeedsInputSchema,
    outputSchema: DiscoverFeedsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
