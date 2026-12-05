const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

export type YouTubeParseResult =
  | {
      ok: true;
      videoId: string;
      canonicalUrl: string;
      thumbnailUrl: string;
      isShorts: boolean;
    }
  | {
      ok: false;
      error: string;
    };

export function parseYouTubeUrl(rawInput: string): YouTubeParseResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter a YouTube lecture URL.' };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: 'Invalid URL format. Paste a full https://youtube.com/... or https://youtu.be/... link.',
    };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { ok: false, error: 'URL must start with https:// or http://.' };
  }

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return {
      ok: false,
      error: 'Only official YouTube URLs (youtube.com or youtu.be) are supported.',
    };
  }

  let videoId: string | null = null;
  let isShorts = false;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0] ?? '';
    videoId = seg;
  } else {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'watch' || url.pathname === '/') {
      videoId = url.searchParams.get('v');
    } else if (parts[0] === 'shorts' && parts[1]) {
      videoId = parts[1];
      isShorts = true;
    } else if ((parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
      videoId = parts[1];
    }
  }

  if (!videoId || !VIDEO_ID_REGEX.test(videoId)) {
    return {
      ok: false,
      error:
        'Could not extract a valid 11-character YouTube video ID from this URL.',
    };
  }

  return {
    ok: true,
    videoId,
    canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: getYouTubeThumbnailUrl(videoId),
    isShorts,
  };
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}
