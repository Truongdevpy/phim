export interface LocalFavoriteItem {
  movie_slug: string;
  movie_title: string;
  poster: string;
  episode_idx: number;
  progress_sec: number;
  updated_at: string;
}

const STORAGE_KEY = "dux_favorites";

export function readLocalFavorites(): LocalFavoriteItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LocalFavoriteItem[]) : [];
  } catch {
    return [];
  }
}

export function toggleLocalFavorite(item: {
  movieSlug: string;
  movieTitle: string;
  poster: string;
}): boolean {
  const current = readLocalFavorites();
  const exists = current.some((x) => x.movie_slug === item.movieSlug);
  const next = exists
    ? current.filter((x) => x.movie_slug !== item.movieSlug)
    : [
        {
          movie_slug: item.movieSlug,
          movie_title: item.movieTitle,
          poster: item.poster,
          episode_idx: 0,
          progress_sec: 0,
          updated_at: new Date().toISOString(),
        },
        ...current,
      ];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors.
  }
  return !exists;
}

export async function toggleFavoriteWithFallback(item: {
  movieSlug: string;
  movieTitle: string;
  poster: string;
}): Promise<{ favorited: boolean; synced: boolean }> {
  try {
    const res = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggleFavorite",
        movieSlug: item.movieSlug,
        movieTitle: item.movieTitle,
        poster: item.poster,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { favorited: boolean };
      return { favorited: Boolean(data.favorited), synced: true };
    }
  } catch {
    // Fall back to local storage when network/API is unavailable.
  }
  const favorited = toggleLocalFavorite(item);
  return { favorited, synced: false };
}
