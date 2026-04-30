
'use server';

import type { FeedItem } from './lib/types';

// Helper function to introduce a delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Minimal, safe, regex-based XML parser for server-side use.
// This avoids needing a heavy library or browser-only APIs like DOMParser.
function serverSideXmlParse(xml: string) {
    const getText = (xml: string, tag: string): string => {
        const match = xml.match(new RegExp(`<${tag}[^>]*>\\s*<!\\[CDATA\\[(.*?)\\]\\]>\\s*<\\/${tag}>|<${tag}[^>]*>(.*?)</${tag}>`, 'is'));
        return match ? (match[1] || match[2] || '').trim() : '';
    };

    const getAttribute = (xml: string, tag: string, attr: string): string => {
        const match = xml.match(new RegExp(`<${tag}[^>]*${attr}\\s*=\\s*"(.*?)"`, 'i'));
        return match ? match[1].trim() : '';
    };

    const feedTitle = getText(xml, 'channel > title') || getText(xml, 'feed > title');
    const channelImage = getText(xml, 'channel > image > url');

    // Limit to the top 30 items per feed to optimize performance and prevent massive transfers
    const itemMatches = [...xml.matchAll(/<(item|entry)>(.*?)<\/\1>/gis)].slice(0, 30);
    
    const items = itemMatches.map(match => {
        const itemXml = match[2];
        const guid = getText(itemXml, 'guid') || getText(itemXml, 'id');
        const title = getText(itemXml, 'title');
        let link = getText(itemXml, 'link');
        if (!link) {
            link = getAttribute(itemXml, 'link', 'href');
        }
        const description = getText(itemXml, 'description') || getText(itemXml, 'summary');
        const fullContent = getText(itemXml, 'content:encoded');
        const pubDate = getText(itemXml, 'pubDate') || getText(itemXml, 'published') || getText(itemXml, 'updated');

        const itunesImage = getAttribute(itemXml, 'itunes:image', 'href');
        const mediaThumbnail = getAttribute(itemXml, 'media:thumbnail', 'url');
        const enclosure = {
            url: getAttribute(itemXml, 'enclosure', 'url'),
            type: getAttribute(itemXml, 'enclosure', 'type'),
            length: getAttribute(itemXml, 'enclosure', 'length'),
        };

        return {
            guid,
            title,
            link,
            description,
            fullContent: fullContent && fullContent !== description ? fullContent : null,
            pubDate,
            enclosure: enclosure.url ? enclosure : null,
            thumbnailUrl: itunesImage || mediaThumbnail || channelImage || null,
        };
    });

    return { title: feedTitle, items };
}


function calculateReadingTime(htmlString: string | null): number {
    if (!htmlString) return 0;
    const text = htmlString.replace(/<[^>]+>/g, '');
    const wordsPerMinute = 200;
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    return Math.ceil(wordCount / wordsPerMinute);
}

export async function fetchAndParseFeed(
  feedInfo: { url: string; category: string }
): Promise<{ title: string; items: FeedItem[] }> {
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const response = await fetch(feedInfo.url, { 
                cache: 'no-store',
                signal: AbortSignal.timeout(15000) // 15s timeout per attempt
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch feed: ${feedInfo.url} (status: ${response.status})`);
            }
        
            const xmlString = await response.text();
            if (!xmlString) {
                throw new Error(`Empty response from feed: ${feedInfo.url}`);
            }
            
            const parsed = serverSideXmlParse(xmlString);
            
            const items: FeedItem[] = parsed.items.map(item => ({
                ...item,
                feedTitle: parsed.title,
                feedUrl: feedInfo.url,
                feedCategory: feedInfo.category,
                readingTime: calculateReadingTime(item.fullContent || item.description)
            }));
    
            return { title: parsed.title, items };

        } catch (error) {
            lastError = error as Error;
            console.error(`Attempt ${attempt} failed for ${feedInfo.url}:`, error);
            if (attempt < maxRetries) {
                const delayMs = Math.pow(2, attempt) * 1000; // Exponential backoff: 2s, 4s
                console.log(`Retrying in ${delayMs / 1000}s...`);
                await delay(delayMs);
            }
        }
    }
    
    // If all retries fail, throw the last error
    throw lastError;
}
