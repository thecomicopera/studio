
import type { FeedItem, Chapter } from './types';
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

function getElementText(element: Element, tagName: string): string {
  const node = element.querySelector(tagName);
  return node?.textContent?.trim() || '';
}

function getCData(element: Element, tagName: string): string | null {
    const node = Array.from(element.getElementsByTagName(tagName)).find(el => el.namespaceURI?.includes('content')) as Element | undefined;
    if (node) {
        // Find the CDATA section within the node
        for(let i=0; i< node.childNodes.length; i++) {
            if(node.childNodes[i].nodeType === 4) { // CDATA_SECTION_NODE
                return node.childNodes[i].textContent?.trim() || null;
            }
        }
        // Fallback for non-CDATA content
        return node.textContent?.trim() || null;
    }
    return null;
}


function getElementAttribute(element: Element, tagName: string, attribute: string): string {
    const node = element.querySelector(tagName);
    return node?.getAttribute(attribute) || '';
}

function sanitizeHTML(htmlString: string | null): string {
    if (!htmlString) return '';
    
    // Check if running in the browser or on the server (e.g., in an API route)
    if (typeof window === 'undefined') {
        // We're on the server, use JSDOM to create a window/DOM environment
        const window = new JSDOM('').window;
        const serverDOMPurify = DOMPurify(window as any);
        return serverDOMPurify.sanitize(htmlString);
    } else {
        // We're in the browser, DOMPurify will use the browser's DOM
        return DOMPurify.sanitize(htmlString);
    }
}

function calculateReadingTime(htmlString: string | null): number {
    if (!htmlString) return 0;
    // Strip HTML tags to get plain text
    const text = htmlString.replace(/<[^>]+>/g, '');
    const wordsPerMinute = 200;
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    return Math.ceil(wordCount / wordsPerMinute);
}

async function fetchChapters(entry: Element): Promise<Chapter[] | undefined> {
  const chaptersNode = entry.getElementsByTagName('podcast:chapters')[0];
  if (chaptersNode) {
    const url = chaptersNode.getAttribute('url');
    const type = chaptersNode.getAttribute('type');
    if (url && type === 'application/json') {
      try {
        const response = await fetch(`https://corsproxy.io/?${encodeURIComponent(url)}`);
        if (!response.ok) return undefined;
        const data = await response.json();
        if (data.chapters && Array.isArray(data.chapters)) {
          return data.chapters.filter(
            (c: any): c is Chapter =>
              typeof c.startTime === 'number' && typeof c.title === 'string'
          );
        }
      } catch (error) {
        console.error('Failed to fetch or parse podcast chapters:', error);
      }
    }
  }
  return undefined;
}


export async function parseRSS(
  xmlString: string,
  feedInfo: { url: string; category: string }
): Promise<{ title: string; items: FeedItem[] }> {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');
  const errorNode = doc.querySelector('parsererror');
  if (errorNode) {
    console.error('Error parsing XML for feed:', feedInfo.url, errorNode.textContent);
    throw new Error(`Failed to parse XML for ${feedInfo.url}`);
  }

  const feedTitle = getElementText(doc, 'channel > title') || getElementText(doc, 'feed > title') || 'Untitled Feed';
  
  const channelNode = doc.querySelector('channel');
  let channelItunesImage : string | null = null;
  if(channelNode){
      const itunesImage = channelNode.getElementsByTagName('itunes:image')[0];
      if(itunesImage) {
          channelItunesImage = itunesImage.getAttribute('href');
      }
  }
  const channelImage = getElementText(doc, 'channel > image > url');
  const channelFallbackImage = channelItunesImage || channelImage;

  const entries = Array.from(doc.querySelectorAll('item, entry'));

  const itemsPromises = entries.map(async (entry): Promise<FeedItem> => {
    const guid = getElementText(entry, 'guid') || getElementText(entry, 'id');
    const title = getElementText(entry, 'title');
    
    let link = getElementText(entry, 'link');
    if (!link) {
      link = getElementAttribute(entry, 'link', 'href');
    }

    const descriptionContent = getElementText(entry, 'description') || getElementText(entry, 'summary');
    const fullContent = getCData(entry, 'encoded') || getElementText(entry, 'content');
    
    const pubDate = getElementText(entry, 'pubDate') || getElementText(entry, 'published') || getElementText(entry, 'updated');

    const itunesImageElements = entry.getElementsByTagName('itunes:image');
    const mediaThumbnailElements = entry.getElementsByTagName('media:thumbnail');

    const itunesImageHref = itunesImageElements.length > 0 ? itunesImageElements[0].getAttribute('href') : null;
    const mediaThumbnailUrlAttr = mediaThumbnailElements.length > 0 ? mediaThumbnailElements[0].getAttribute('url') : null;
    
    const imageUrlFromImageTag = entry.querySelector('image > url')?.textContent?.trim() || null;
    
    let imageFromDescription: string | null = null;
    if (typeof window !== 'undefined' && descriptionContent) {
        const descriptionDoc = parser.parseFromString(descriptionContent, 'text/html');
        const imgTag = descriptionDoc.querySelector('img');
        imageFromDescription = imgTag?.getAttribute('src') || null;
    }

    const itemThumbnailUrl =
      itunesImageHref ||
      mediaThumbnailUrlAttr ||
      imageUrlFromImageTag ||
      imageFromDescription;

    const thumbnailUrl = itemThumbnailUrl || channelFallbackImage;

    const enclosureNode = entry.querySelector('enclosure');
    const enclosure = enclosureNode
      ? {
          url: enclosureNode.getAttribute('url') || '',
          type: enclosureNode.getAttribute('type') || '',
          length: enclosureNode.getAttribute('length') || '',
        }
      : null;

    const chapters = await fetchChapters(entry);

    const sanitizedDescription = sanitizeHTML(descriptionContent);
    const sanitizedFullContent = sanitizeHTML(fullContent);

    const readingTime = calculateReadingTime(sanitizedFullContent || sanitizedDescription);

    return {
      guid,
      feedTitle,
      feedUrl: feedInfo.url,
      feedCategory: feedInfo.category,
      title,
      link,
      description: sanitizedDescription,
      fullContent: sanitizedFullContent && sanitizedFullContent !== sanitizedDescription ? sanitizedFullContent : null,
      pubDate,
      enclosure,
      thumbnailUrl: thumbnailUrl || null,
      readingTime: readingTime > 0 ? readingTime : undefined,
      chapters,
    };
  });

  const items = await Promise.all(itemsPromises);

  return { title: feedTitle, items };
}
