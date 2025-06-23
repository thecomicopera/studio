import type { FeedItem } from './types';

function getElementText(element: Element, tagName: string): string {
  const node = element.querySelector(tagName);
  return node?.textContent?.trim() || '';
}

function getElementAttribute(element: Element, tagName: string, attribute: string): string {
    const node = element.querySelector(tagName);
    return node?.getAttribute(attribute) || '';
}


export function parseRSS(
  xmlString: string,
  feedInfo: { url: string; category: string }
): { title: string; items: FeedItem[] } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');
  const errorNode = doc.querySelector('parsererror');
  if (errorNode) {
    console.error('Error parsing XML for feed:', feedInfo.url, errorNode.textContent);
    throw new Error(`Failed to parse XML for ${feedInfo.url}`);
  }

  const feedTitle = getElementText(doc, 'channel > title') || getElementText(doc, 'feed > title') || 'Untitled Feed';
  
  const channelItunesImage = doc.querySelector('channel > itunes\\:image')?.getAttribute('href');
  const channelImage = getElementText(doc, 'channel > image > url');
  const channelFallbackImage = channelItunesImage || channelImage;

  const entries = Array.from(doc.querySelectorAll('item, entry'));

  const items = entries.map((entry): FeedItem => {
    const guid = getElementText(entry, 'guid') || getElementText(entry, 'id');
    const title = getElementText(entry, 'title');
    
    let link = getElementText(entry, 'link');
    if (!link) {
      link = getElementAttribute(entry, 'link', 'href');
    }

    const descriptionContent = getElementText(entry, 'description') || getElementText(entry, 'summary') || getElementText(entry, 'content');
    
    const pubDate = getElementText(entry, 'pubDate') || getElementText(entry, 'published') || getElementText(entry, 'updated');

    const itunesImageNode = entry.querySelector('itunes\\:image');
    const mediaThumbnailNode = entry.querySelector('media\\:thumbnail');
    const imageUrlFromImageTag = getElementText(entry, 'image > url');
    
    let imageFromDescription: string | null = null;
    if (typeof window !== 'undefined' && descriptionContent) {
        const parser = new DOMParser();
        const descriptionDoc = parser.parseFromString(descriptionContent, 'text/html');
        const imgTag = descriptionDoc.querySelector('img');
        imageFromDescription = imgTag?.getAttribute('src') || null;
    }

    const itemThumbnailUrl =
      itunesImageNode?.getAttribute('href') ||
      mediaThumbnailNode?.getAttribute('url') ||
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

    return {
      guid,
      feedTitle,
      feedUrl: feedInfo.url,
      feedCategory: feedInfo.category,
      title,
      link,
      description: descriptionContent,
      pubDate,
      enclosure,
      thumbnailUrl: thumbnailUrl || null,
    };
  });

  return { title: feedTitle, items };
}
