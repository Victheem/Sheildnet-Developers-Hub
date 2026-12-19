import { Router } from 'express';
import { attachSession, requireAuth, requireRole } from './authRoutes.ts';

export interface FacebookFetchedDraft {
  externalId: string;
  title: string;
  description: string;
  suggestedPriceNgn: number | null;
  imageUrls: string[];
  videoUrls: string[];
  permalinkUrl: string;
  createdTime: string;
}

function isValidFacebookPageId(id: string): boolean {
  return /^[0-9]{5,32}$/.test(id.trim());
}

function extractSuggestedPrice(text: string): number | null {
  if (!text) return null;
  // Matches formats like ₦25M, N25.5M, ₦5,000,000, 14m, etc.
  const millionMatch = text.match(/(?:₦|NGN|\bN)?\s*(\d+(?:\.\d+)?)\s*(?:m|million)\b/i);
  if (millionMatch?.[1]) {
    const val = Number(millionMatch[1]);
    if (Number.isFinite(val) && val > 0 && val < 50000) {
      return Math.round(val * 1_000_000);
    }
  }
  const fullMatch = text.match(/(?:₦|NGN)\s*([\d,]{6,15})/i);
  if (fullMatch?.[1]) {
    const val = Number(fullMatch[1].replace(/,/g, ''));
    if (Number.isFinite(val) && val >= 100_000) {
      return Math.round(val);
    }
  }
  return null;
}

function buildSuggestedTitle(message: string): string {
  const firstLine = message
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length >= 4);
  if (!firstLine) return 'Facebook Property Listing';
  return firstLine.length > 85 ? `${firstLine.slice(0, 82).trim()}...` : firstLine;
}

function sanitizeHttpUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function createFacebookSyncRouter(): Router {
  const router = Router();

  router.get(
    '/admin/facebook-sync/status',
    attachSession,
    requireAuth,
    requireRole('PLATFORM_ADMIN'),
    (_req, res) => {
      const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
      const accessToken = (process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
      const configured = Boolean(pageId && accessToken && isValidFacebookPageId(pageId));

      res.json({
        configured,
        pageIdMasked:
          pageId && pageId.length > 4 ? `••••${pageId.slice(-4)}` : null,
      });
    }
  );

  router.post(
    '/admin/facebook-sync',
    attachSession,
    requireAuth,
    requireRole('PLATFORM_ADMIN'),
    async (_req, res) => {
      const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
      const accessToken = (process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();

      if (!pageId || !accessToken || !isValidFacebookPageId(pageId)) {
        return res.status(200).json({
          configured: false,
          posts: [] as FacebookFetchedDraft[],
          message:
            'Connect your Facebook Business Page by adding FACEBOOK_PAGE_ID (numeric Page ID) and FACEBOOK_PAGE_ACCESS_TOKEN in your project Secrets.',
        });
      }

      try {
        const fields =
          'id,message,created_time,permalink_url,full_picture,attachments{media_type,url,media,subattachments{media_type,url,media}}';
        const graphUrl = new URL(`https://graph.facebook.com/v19.0/${pageId}/posts`);
        graphUrl.searchParams.set('fields', fields);
        graphUrl.searchParams.set('limit', '12');
        graphUrl.searchParams.set('access_token', accessToken);

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        let fbResp: Response;
        try {
          fbResp = await fetch(graphUrl.toString(), { signal: controller.signal });
        } finally {
          clearTimeout(timeout);
        }

        const payload: any = await fbResp.json().catch(() => ({}));
        if (!fbResp.ok || payload?.error) {
          return res.status(502).json({
            configured: true,
            posts: [],
            error: 'FACEBOOK_API_ERROR',
            message:
              payload?.error?.message ||
              'Could not fetch posts from your Facebook Business Page. Check your Page ID and access token permissions.',
          });
        }

        const rawItems: any[] = Array.isArray(payload?.data) ? payload.data : [];
        const posts: FacebookFetchedDraft[] = rawItems.map((post) => {
          const message = String(post?.message || '').trim();
          const imageSet = new Set<string>();
          const videoSet = new Set<string>();

          const fullPic = sanitizeHttpUrl(post?.full_picture);
          if (fullPic) imageSet.add(fullPic);

          const attachments: any[] = Array.isArray(post?.attachments?.data)
            ? post.attachments.data
            : [];
          for (const att of attachments) {
            const mediaType = String(att?.media_type || '').toLowerCase();
            const imgSrc = sanitizeHttpUrl(att?.media?.image?.src);
            const attUrl = sanitizeHttpUrl(att?.url);
            const vidSrc = sanitizeHttpUrl(att?.media?.source);

            if (mediaType === 'video' || mediaType === 'video_inline') {
              if (vidSrc) videoSet.add(vidSrc);
              else if (attUrl) videoSet.add(attUrl);
              if (imgSrc) imageSet.add(imgSrc);
            } else if (imgSrc) {
              imageSet.add(imgSrc);
            }

            const subs: any[] = Array.isArray(att?.subattachments?.data)
              ? att.subattachments.data
              : [];
            for (const sub of subs) {
              const subType = String(sub?.media_type || '').toLowerCase();
              const subImg = sanitizeHttpUrl(sub?.media?.image?.src);
              const subUrl = sanitizeHttpUrl(sub?.url);
              const subVid = sanitizeHttpUrl(sub?.media?.source);
              if (subType === 'video' || subType === 'video_inline') {
                if (subVid) videoSet.add(subVid);
                else if (subUrl) videoSet.add(subUrl);
              } else if (subImg) {
                imageSet.add(subImg);
              }
            }
          }

          const permalinkUrl = sanitizeHttpUrl(post?.permalink_url) || '';
          if (videoSet.size === 0 && permalinkUrl && /\/(videos|reel|watch)\b/i.test(permalinkUrl)) {
            videoSet.add(permalinkUrl);
          }

          return {
            externalId: String(post?.id || ''),
            title: buildSuggestedTitle(message),
            description: message || 'Imported from Facebook Business Page.',
            suggestedPriceNgn: extractSuggestedPrice(message),
            imageUrls: Array.from(imageSet),
            videoUrls: Array.from(videoSet),
            permalinkUrl,
            createdTime: String(post?.created_time || new Date().toISOString()),
          };
        });

        return res.json({
          configured: true,
          posts,
          message: `Fetched ${posts.length} recent post(s) from your Facebook Business Page.`,
        });
      } catch (err: any) {
        return res.status(502).json({
          configured: true,
          posts: [],
          error: 'FACEBOOK_FETCH_FAILED',
          message:
            err?.name === 'AbortError'
              ? 'Facebook Page request timed out. Please try again.'
              : 'Unable to reach Meta Graph API right now.',
        });
      }
    }
  );

  return router;
}
