import { useEffect } from 'react';

const BASE_URL = 'https://raabtanow.com';

function upsertMeta(attrName, attrValue, content) {
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

/**
 * Client-side SEO updater for the React SPA.
 * Synchronizes document.title, canonical URL, Open Graph/Twitter tags, meta description, and robots state.
 */
export default function SEOHead({
  title,
  description,
  canonicalPath = '',
  isIndexable = true,
}) {
  useEffect(() => {
    const fullTitle = title
      ? (title.includes('RaabtaNow') ? title : `${title} | RaabtaNow`)
      : 'Online Rishta in Pakistan | Serious Proposals | RaabtaNow';

    document.title = fullTitle;

    // Normalize canonical URL (homepage keeps trailing slash; subpaths strip trailing slash)
    const cleanPath = (canonicalPath || '').replace(/^\/+|\/+$/g, '');
    const canonicalUrl = cleanPath ? `${BASE_URL}/${cleanPath}` : `${BASE_URL}/`;

    // Update Meta Description & Social Descriptions
    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
      upsertMeta('name', 'twitter:description', description);
    }

    // Update Social Titles & URLs
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('name', 'twitter:title', fullTitle);
    if (isIndexable) {
      upsertMeta('property', 'og:url', canonicalUrl);
      upsertMeta('name', 'twitter:url', canonicalUrl);
    }

    // Update Canonical URL
    let canonicalTag = document.querySelector('link[rel="canonical"]');
    if (isIndexable) {
      if (!canonicalTag) {
        canonicalTag = document.createElement('link');
        canonicalTag.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalTag);
      }
      canonicalTag.setAttribute('href', canonicalUrl);
    } else if (canonicalTag) {
      canonicalTag.remove();
    }

    // Update Robots Meta
    upsertMeta(
      'name',
      'robots',
      isIndexable
        ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        : 'noindex, nofollow, noarchive, nosnippet'
    );
  }, [title, description, canonicalPath, isIndexable]);

  return null;
}
