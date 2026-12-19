import { AdminMediaListing } from '../types';

export type VideoEmbedKind =
  | 'youtube'
  | 'vimeo'
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'video'
  | 'link';

export interface ParsedVideoEmbed {
  kind: VideoEmbedKind;
  safeUrl: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  platformLabel: string;
}

/**
 * Validates external URLs safely (blocks javascript:, vbscript:, data:text/html, etc.).
 * Allows https://, http://, and local /assets/ paths.
 */
export function sanitizeExternalUrl(raw: string): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/assets/')) return trimmed;
  if (trimmed.startsWith('blob:')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates image URLs safely (allows https://, http://, /assets/, and data:image/*).
 */
export function sanitizeImageUrl(raw: string): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:image/')) return trimmed;
  if (trimmed.startsWith('/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Parses YouTube, Vimeo, TikTok, Instagram, Facebook, or direct MP4/WebM URLs
 * into safe embeddable metadata so videos play inline with zero local storage.
 */
export function parseVideoEmbed(rawUrl: string): ParsedVideoEmbed | null {
  const safeUrl = sanitizeExternalUrl(rawUrl);
  if (!safeUrl) return null;

  if (safeUrl.startsWith('blob:') || /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(safeUrl)) {
    return {
      kind: 'video',
      safeUrl,
      platformLabel: safeUrl.startsWith('blob:') ? 'Uploaded Video' : 'Direct Video',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(safeUrl);
  } catch {
    return { kind: 'link', safeUrl, platformLabel: 'Video Link' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const pathname = parsed.pathname;

  // YouTube (watch, youtu.be, shorts, embed)
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = pathname.split('/').filter(Boolean)[0] || '';
    } else if (pathname.startsWith('/shorts/')) {
      videoId = pathname.split('/')[2] || '';
    } else if (pathname.startsWith('/embed/')) {
      videoId = pathname.split('/')[2] || '';
    } else {
      videoId = parsed.searchParams.get('v') || '';
    }
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        kind: 'youtube',
        safeUrl,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        platformLabel: 'YouTube',
      };
    }
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = pathname.match(/\/(\d{6,14})/);
    if (match?.[1]) {
      return {
        kind: 'vimeo',
        safeUrl,
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
        platformLabel: 'Vimeo',
      };
    }
  }

  // TikTok
  if (host === 'tiktok.com' || host === 'm.tiktok.com' || host === 'vm.tiktok.com') {
    const match = pathname.match(/\/video\/(\d{8,24})/);
    if (match?.[1]) {
      return {
        kind: 'tiktok',
        safeUrl,
        embedUrl: `https://www.tiktok.com/embed/v2/${match[1]}`,
        platformLabel: 'TikTok',
      };
    }
    return { kind: 'link', safeUrl, platformLabel: 'TikTok' };
  }

  // Instagram Reel / Post / TV
  if (host === 'instagram.com' || host === 'm.instagram.com') {
    const match = pathname.match(/^\/(reel|p|tv)\/([a-zA-Z0-9_-]{5,32})/);
    if (match?.[1] && match?.[2]) {
      return {
        kind: 'instagram',
        safeUrl,
        embedUrl: `https://www.instagram.com/${match[1]}/${match[2]}/embed`,
        platformLabel: 'Instagram',
      };
    }
    return { kind: 'link', safeUrl, platformLabel: 'Instagram' };
  }

  // Facebook Videos / Reels / Watch
  if (host === 'facebook.com' || host === 'm.facebook.com' || host === 'fb.watch') {
    return {
      kind: 'facebook',
      safeUrl,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(safeUrl)}&show_text=false`,
      platformLabel: 'Facebook',
    };
  }

  return {
    kind: 'link',
    safeUrl,
    platformLabel: 'External Video',
  };
}

export interface ListingSharePackage {
  listingUrl: string;
  caption: string;
  whatsappHref: string;
  facebookHref: string;
  instagramUrl: string;
  tiktokUrl: string;
}

/**
 * Generates clean, SEO-friendly share captions and safe anchor hrefs
 * for WhatsApp, Facebook, Instagram, and TikTok without exposing private contacts.
 */
export function buildListingSharePackage(
  item: Pick<
    AdminMediaListing,
    | 'title'
    | 'priceNgn'
    | 'district'
    | 'city'
    | 'titleType'
    | 'paymentPlanText'
    | 'sizeSqm'
    | 'bedrooms'
    | 'description'
  >,
  originOverride?: string
): ListingSharePackage {
  const origin =
    originOverride ||
    (typeof window !== 'undefined' ? window.location.origin : '');
  const listingUrl = origin ? `${origin}/market` : '/market';

  const specs: string[] = [];
  if (item.sizeSqm) specs.push(`${item.sizeSqm} sqm`);
  if (item.bedrooms) specs.push(`${item.bedrooms} Beds`);

  const lines = [
    `🏡 ${item.title}`,
    `📍 ${item.district}, ${item.city}`,
    `💰 ₦${item.priceNgn.toLocaleString()}${specs.length ? ` · ${specs.join(' · ')}` : ''}`,
    `📜 Title: ${item.titleType}`,
    `💳 Payment: ${item.paymentPlanText}`,
    '',
    item.description.length > 180
      ? `${item.description.slice(0, 177).trim()}...`
      : item.description,
    '',
    `View full photos, video & site details: ${listingUrl}`,
    '#AbujaRealEstate #ShieldNetHub #VerifiedProperty #NigeriaRealEstate',
  ];

  const caption = lines.join('\n');

  return {
    listingUrl,
    caption,
    whatsappHref: `https://wa.me/?text=${encodeURIComponent(caption)}`,
    facebookHref: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      listingUrl
    )}&quote=${encodeURIComponent(caption)}`,
    instagramUrl: 'https://www.instagram.com/',
    tiktokUrl: 'https://www.tiktok.com/upload',
  };
}
