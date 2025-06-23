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
  feedUrl: string,
  feedCategory: string
): FeedItem[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');
  const errorNode = doc.querySelector('parsererror');
  if (errorNode) {
    console.error('Error parsing XML for feed:', feedUrl, errorNode.textContent);
    throw new Error(`Failed to parse XML for ${feedUrl}`);
  }

  const feedTitle = getElementText(doc, 'channel > title') || getElementText(doc, 'feed > title');
  const entries = Array.from(doc.querySelectorAll('item, entry'));

  return entries.map((entry) => {
    const title = getElementText(entry, 'title');
    
    let link = getElementText(entry, 'link');
    if (!link) {
      link = getElementAttribute(entry, 'link', 'href');
    }

    const descriptionContent = getElementText(entry, 'description') || getElementText(entry, 'summary') || getElementText(entry, 'content');
    
    const pubDate = getElementText(entry, 'pubDate') || getElementText(entry, 'published') || getElementText(entry, 'updated');

    const enclosureNode = entry.querySelector('enclosure');
    const enclosure = enclosureNode
      ? {
          url: enclosureNode.getAttribute('url') || '',
          type: enclosureNode.getAttribute('type') || '',
          length: enclosureNode.getAttribute('length') || '',
        }
      : null;

    return {
      feedTitle,
      feedUrl,
      feedCategory,
      title,
      link,
      description: descriptionContent,
      pubDate,
      enclosure,
    };
  });
}
