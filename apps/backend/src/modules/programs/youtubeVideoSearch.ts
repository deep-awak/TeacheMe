export type MatchedYouTubeVideo = {
  videoId: string;
  videoTitle: string;
  videoCredit: string;
  videoDuration?: string;
  youtubeWatchUrl: string;
};

type VideoRenderer = {
  videoId?: string;
  title?: { runs?: Array<{ text?: string }>; simpleText?: string };
  ownerText?: { runs?: Array<{ text?: string }> };
  lengthText?: { simpleText?: string };
  navigationEndpoint?: { commandMetadata?: { webCommandMetadata?: { url?: string } } };
};

const VALID_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const searchCache = new Map<string, MatchedYouTubeVideo | null>();

function extractRunsText(runs?: Array<{ text?: string }>): string {
  return (runs ?? []).map((item) => item.text ?? '').join('').trim();
}

function buildSearchTerms(matiere: string, chapitre: string, classeNom: string): string {
  const cleanChapter = chapitre
    .replace(/^progression annuelle\s*[—–-]\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 70);
  const cleanSubject = matiere.trim();
  const cleanClass = classeNom.trim();
  return `${cleanSubject} ${cleanChapter} cours ${cleanClass}`.replace(/\s+/g, ' ').trim();
}

function extractVideosFromHtml(html: string): MatchedYouTubeVideo[] {
  const marker = 'ytInitialData = ';
  const markerIndex = html.indexOf(marker);
  if (markerIndex < 0) return [];
  const start = markerIndex + marker.length;
  const end = html.indexOf(';</script>', start);
  if (end <= start) return [];

  let data: unknown;
  try {
    data = JSON.parse(html.slice(start, end)) as unknown;
  } catch {
    return [];
  }

  const root = data as {
    contents?: {
      twoColumnSearchResultsRenderer?: {
        primaryContents?: {
          sectionListRenderer?: {
            contents?: Array<{
              itemSectionRenderer?: {
                contents?: Array<{ videoRenderer?: VideoRenderer }>;
              };
            }>;
          };
        };
      };
    };
  };

  const sections =
    root.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents ?? [];
  const items = sections.flatMap((section) => section.itemSectionRenderer?.contents ?? []);

  const results: MatchedYouTubeVideo[] = [];
  for (const item of items) {
    const video = item.videoRenderer;
    if (!video?.videoId || !VALID_VIDEO_ID.test(video.videoId)) continue;
    const url = video.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url ?? '';
    if (url.includes('/shorts/')) continue;
    const duration = video.lengthText?.simpleText?.trim();
    if (!duration) continue; // Skip live streams without fixed duration.
    const title = extractRunsText(video.title?.runs) || video.title?.simpleText?.trim() || '';
    if (!title) continue;
    const channel = extractRunsText(video.ownerText?.runs) || 'YouTube Éducation';
    results.push({
      videoId: video.videoId,
      videoTitle: title.slice(0, 140),
      videoCredit: channel.slice(0, 80),
      videoDuration: duration.slice(0, 20),
      youtubeWatchUrl: `https://www.youtube.com/watch?v=${video.videoId}`,
    });
  }
  return results;
}

export async function resolveCurriculumYouTubeVideo(params: {
  matiere: string;
  chapitre: string;
  classeNom: string;
}): Promise<MatchedYouTubeVideo | null> {
  const query = buildSearchTerms(params.matiere, params.chapitre, params.classeNom);
  const cacheKey = query.toLocaleLowerCase('fr');
  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey) ?? null;
  }

  try {
    const response = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.5',
          Cookie: 'SOCS=CAI',
        },
        signal: AbortSignal.timeout(8_000),
      },
    );
    if (!response.ok) {
      searchCache.set(cacheKey, null);
      return null;
    }
    const html = await response.text();
    const videos = extractVideosFromHtml(html);
    const chosen = videos[0] ?? null;
    searchCache.set(cacheKey, chosen);
    return chosen;
  } catch {
    return null;
  }
}

export function clearYouTubeSearchCache(): void {
  searchCache.clear();
}
