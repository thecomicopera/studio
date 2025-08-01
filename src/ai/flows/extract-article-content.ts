// Extracts the main content of an article from a given URL.
//
// - extractArticleContent - A function that takes a URL and returns the article's text content.

'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const CORS_PROXY_URL = 'https://corsproxy.io/?';

const ExtractArticleContentInputSchema = z.object({
  url: z.string().url().describe('The URL of the article to read.'),
});
type ExtractArticleContentInput = z.infer<typeof ExtractArticleContentInputSchema>;


const ExtractArticleContentOutputSchema = z.object({
  content: z.string().describe('The extracted main content of the article, formatted as clean HTML.'),
});
type ExtractArticleContentOutput = z.infer<typeof ExtractArticleContentOutputSchema>;


export async function extractArticleContent(input: ExtractArticleContentInput): Promise<ExtractArticleContentOutput> {
  return extractArticleContentFlow(input);
}


const extractArticleContentFlow = ai.defineFlow(
  {
    name: 'extractArticleContentFlow',
    inputSchema: ExtractArticleContentInputSchema,
    outputSchema: ExtractArticleContentOutputSchema,
  },
  async (input) => {
    const proxiedUrl = `${CORS_PROXY_URL}${encodeURIComponent(input.url)}`;
    console.log(`Attempting to extract content from proxied URL: ${proxiedUrl}`);
    
    // Use a simple fetch to get the HTML content of the page.
    // Note: This runs on the server, but we use a proxy to avoid bot detection.
    const response = await fetch(proxiedUrl);
    if (!response.ok) {
        throw new Error(`Failed to fetch URL: ${response.statusText}`);
    }
    const htmlContent = await response.text();
    
    // Add a check to ensure the response is not empty
    if (!htmlContent || htmlContent.trim() === '') {
        throw new Error(`Received an empty response from the proxy for URL: ${input.url}. The site may be blocking requests.`);
    }

    const { output } = await ai.generate({
        prompt: `You are a web content extractor. Your task is to extract the main article content from the following HTML. 
        Return only the core article text and its original HTML formatting (paragraphs, links, etc.). 
        Exclude all navigation, ads, sidebars, comments, and other non-essential elements.
        
        HTML Content:
        \`\`\`html
        ${htmlContent}
        \`\`\`
        `,
        output: {
            schema: ExtractArticleContentOutputSchema
        },
        config: {
          temperature: 0.1, // Lower temperature for more deterministic output
        }
    });
    
    return output!;
  }
);
