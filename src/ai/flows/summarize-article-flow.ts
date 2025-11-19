
'use server';
/**
 * @fileOverview An AI flow for summarizing article content and generating an audio version.
 *
 * - summarizeArticle - A function that handles the summarization and TTS process.
 * - SummarizeArticleInput - The input type for the summarizeArticle function.
 * - SummarizeArticleOutput - The return type for the summarizeArticle function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import wav from 'wav';
import { googleAI } from '@genkit-ai/googleai';

export const SummarizeArticleInputSchema = z.object({
  content: z.string().describe('The full text content of the article to be summarized.'),
});
export type SummarizeArticleInput = z.infer<typeof SummarizeArticleInputSchema>;

export const SummarizeArticleOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the article content.'),
  audioDataUri: z.string().describe("A data URI of the summary audio in WAV format. Expected format: 'data:audio/wav;base64,<encoded_data>'."),
});
export type SummarizeArticleOutput = z.infer<typeof SummarizeArticleOutputSchema>;

export async function summarizeArticle(input: SummarizeArticleInput): Promise<SummarizeArticleOutput> {
  return summarizeArticleFlow(input);
}

const summaryPrompt = ai.definePrompt({
    name: 'summarizeArticlePrompt',
    input: { schema: z.object({ content: z.string() }) },
    output: { schema: z.object({ summary: z.string() }) },
    prompt: `Summarize the following article content into a few concise paragraphs. Focus on the key takeaways and main points.

    Article Content:
    {{{content}}}
    `,
});


async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs: any[] = [];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}


const summarizeArticleFlow = ai.defineFlow(
  {
    name: 'summarizeArticleFlow',
    inputSchema: SummarizeArticleInputSchema,
    outputSchema: SummarizeArticleOutputSchema,
  },
  async (input) => {
    
    const { output: summaryOutput } = await summaryPrompt(input);
    if (!summaryOutput) {
        throw new Error('Failed to generate summary.');
    }
    const summaryText = summaryOutput.summary;

    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Algenib' },
          },
        },
      },
      prompt: summaryText,
    });

    if (!media) {
      throw new Error('no media returned from TTS model');
    }
    
    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );

    const wavBase64 = await toWav(audioBuffer);

    return {
      summary: summaryText,
      audioDataUri: `data:audio/wav;base64,${wavBase64}`,
    };
  }
);
