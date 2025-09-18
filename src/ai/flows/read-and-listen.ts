/**
 * @fileOverview A Genkit flow for extracting article content and converting it to speech.
 *
 * - readAndListenToArticle - A function that takes a URL, extracts content, and returns audio.
 * - ReadAndListenInput - The input type for the flow.
 * - ReadAndListenOutput - The return type for the flow.
 * - extractArticleContent - A helper function to only extract content without speech.
 */
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import wav from 'wav';
import { googleAI } from '@genkit-ai/googleai';

// Define reusable schemas
const UrlInputSchema = z.object({
  url: z.string().url().describe('The URL of the article to read.'),
});

const ArticleContentOutputSchema = z.object({
  content: z
    .string()
    .describe(
      'The extracted main content of the article, formatted as clean text.'
    ),
});

const AudioOutputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      "The generated audio as a data URI. Expected format: 'data:audio/wav;base64,<encoded_data>'"
    ),
});

// Define combined input for the main flow
export const ReadAndListenInputSchema = UrlInputSchema.extend({
  voice: z
    .string()
    .optional()
    .describe('The prebuilt voice to use for generation. Defaults to Algenib.'),
});
export type ReadAndListenInput = z.infer<typeof ReadAndListenInputSchema>;
export type ReadAndListenOutput = z.infer<typeof AudioOutputSchema>;

// Constants
const CORS_PROXY_URL = 'https://corsproxy.io/?';

// Main exported function for the combined flow
export async function readAndListenToArticle(
  input: ReadAndListenInput
): Promise<ReadAndListenOutput> {
  return readAndListenFlow(input);
}

// Exported function for just extracting content
export async function extractArticleContent(
  input: z.infer<typeof UrlInputSchema>
): Promise<z.infer<typeof ArticleContentOutputSchema>> {
  return extractContentFlow(input);
}

/**
 * Converts raw PCM audio data into a WAV file format encoded in Base64.
 */
async function toWav(
  pcmData: Buffer,
  channels = 1,
  sampleRate = 24000,
  bitDepth = 16
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({ channels, sampleRate, bitDepth });
    const buffers: Buffer[] = [];
    writer.on('data', (chunk) => buffers.push(chunk));
    writer.on('end', () => resolve(Buffer.concat(buffers).toString('base64')));
    writer.on('error', reject);
    writer.write(pcmData);
    writer.end();
  });
}

// Internal flow for content extraction only
const extractContentFlow = ai.defineFlow(
  {
    name: 'extractArticleContentFlow',
    inputSchema: UrlInputSchema,
    outputSchema: ArticleContentOutputSchema,
  },
  async (input) => {
    const proxiedUrl = `${CORS_PROXY_URL}${encodeURIComponent(input.url)}`;
    const response = await fetch(proxiedUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.statusText}`);
    }
    const htmlContent = await response.text();

    if (!htmlContent || htmlContent.trim() === '') {
      throw new Error(
        `Received an empty response from the proxy for URL: ${input.url}.`
      );
    }

    const { output } = await ai.generate({
      prompt: `You are a web content extractor. Your task is to extract the main article content from the following HTML. 
        Return only the core article text as plain text, stripped of all HTML formatting. 
        Exclude all navigation, ads, sidebars, comments, and other non-essential elements.
        
        HTML Content:
        \`\`\`html
        ${htmlContent}
        \`\`\`
        `,
      output: { schema: ArticleContentOutputSchema },
      config: { temperature: 0 },
    });
    return output!;
  }
);

// Main combined flow
const readAndListenFlow = ai.defineFlow(
  {
    name: 'readAndListenFlow',
    inputSchema: ReadAndListenInputSchema,
    outputSchema: AudioOutputSchema,
  },
  async ({ url, voice }) => {
    // Step 1: Extract content
    const { content } = await extractContentFlow({ url });

    if (!content || content.trim() === '') {
      throw new Error('No content could be extracted from the URL.');
    }
    
    // Trim the text to a reasonable length for the TTS API.
    const trimmedText = content.substring(0, 4000);

    // Step 2: Convert to speech
    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || 'Algenib' },
          },
        },
      },
      prompt: trimmedText,
    });

    if (!media?.url) {
      throw new Error('No audio media returned from the TTS model.');
    }

    // Step 3: Convert to WAV
    const pcmData = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );
    const wavData = await toWav(pcmData);

    return {
      audioDataUri: `data:audio/wav;base64,${wavData}`,
    };
  }
);
