import type { HeroSlide, MovieItem } from "@/components/sites/auraflix/data";
import { createSupabasePublicClient } from "./supabase/server";

export type SourceProvider = "KKPhim" | "OPhim" | "NguonC" | "VSMov";

export interface SourceEpisode {
  name: string;
  slug: string;
  m3u8?: string;
  embed?: string;
}

export interface MovieSourceServer {
  id: string;
  provider: SourceProvider;
  serverName: string;
  episodes: SourceEpisode[];
}

export interface MovieSourcesResult {
  slug: string;
  movie: MovieItem | null;
  servers: MovieSourceServer[];
  fetchedAt: string;
  activeProviders: SourceProvider[];
}

export interface HomeCatalogData {
  heroSlides: HeroSlide[];
  latestMovies: MovieItem[];
  singleMovies: MovieItem[];
  seriesMovies: MovieItem[];
  animeMovies: MovieItem[];
  tvShows: MovieItem[];
  koreanMovies: MovieItem[];
  chineseMovies: MovieItem[];
  vietnameseMovies: MovieItem[];
  adBannerText: string;
  adBannerHref: string;
}

export interface MangaItem {
  id: string;
  slug: string;
  name: string;
  thumb: string;
  status: string;
  categories: string[];
  latestChapter: string;
}

const LIST_REVALIDATE_SEC = 300;
const DETAIL_REVALIDATE_SEC = 600;
const FETCH_TIMEOUT_MS = 7000;
const KK_IMG_CDN = "https://phimimg.com/";

function resolveImageUrl(raw: unknown, cdnBase = KK_IMG_CDN): string {
  if (typeof raw !== "string" || !raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `${cdnBase}${raw.replace(/^\/+/, "")}`;
}

async function fetchJsonWithCache<T>(
  url: string,
  revalidate: number
): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "PhimMoi-Server/2.0",
      },
      next: { revalidate },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function normalizeKeyPart(text: string | undefined): string {
  return (text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function getMovieIdentityKeys(m: Pick<MovieItem, "slug" | "title" | "originalTitle" | "year">): string[] {
  const keys = [m.slug.trim().toLowerCase()];
  const origKey = normalizeKeyPart(m.originalTitle);
  const titleKey = normalizeKeyPart(m.title);
  const yr = (m.year ?? "").trim();
  if (origKey.length >= 3) keys.push(`orig:${origKey}:${yr}`);
  if (titleKey.length >= 3) keys.push(`title:${titleKey}:${yr}`);
  return keys;
}

export function dedupeMovies(items: MovieItem[]): MovieItem[] {
  const seen = new Set<string>();
  const out: MovieItem[] = [];
  for (const item of items) {
    if (!item.slug) continue;
    const keys = getMovieIdentityKeys(item);
    if (keys.some((k) => seen.has(k))) continue;
    for (const k of keys) seen.add(k);
    out.push(item);
  }
  return out;
}
interface RawKkListItem {
  _id?: string;
  name?: string;
  origin_name?: string;
  slug?: string;
  thumb_url?: string;
  poster_url?: string;
  year?: number | string;
  quality?: string;
  lang?: string;
  episode_current?: string;
  time?: string;
  category?: Array<{ name?: string }>;
  country?: Array<{ name?: string }>;
}

interface KkV1Response {
  status?: boolean | string;
  data?: {
    APP_DOMAIN_CDN_IMAGE?: string;
    items?: RawKkListItem[];
    params?: {
      pagination?: {
        totalItems?: number;
        totalPages?: number;
        currentPage?: number;
      };
    };
  };
}

interface VsmovListResponse {
  status?: boolean | string;
  pathImage?: string;
  items?: RawKkListItem[];
}

interface KkLatestResponse {
  items?: RawKkListItem[];
}

interface NguonCListResponse {
  items?: Array<{
    name?: string;
    original_name?: string;
    slug?: string;
    thumb_url?: string;
    poster_url?: string;
    current_episode?: string;
    quality?: string;
    language?: string;
    time?: string;
  }>;
}

function mapKkItem(item: RawKkListItem, cdnBase: string, idx: number): MovieItem {
  const slug = item.slug ?? `phim-${idx}`;
  const thumb = resolveImageUrl(item.thumb_url, cdnBase);
  const poster = resolveImageUrl(item.poster_url, cdnBase);
  const badges: string[] = [];
  if (item.episode_current) badges.push(item.episode_current);
  if (item.quality) badges.push(item.quality);
  if (item.lang) badges.push(item.lang);
  if (badges.length === 0) badges.push("HD", "Vietsub");

  return {
    id: item._id ?? `kk-${slug}-${idx}`,
    slug,
    title: item.name ?? "Đang cập nhật",
    originalTitle: item.origin_name ?? "",
    image: thumb || poster,
    poster: poster || thumb,
    year: String(item.year ?? ""),
    quality: item.quality ?? "HD",
    episode: item.episode_current ?? "Full",
    audio: item.lang ?? "Vietsub",
    country: item.country?.[0]?.name,
    duration: item.time,
    genres: (item.category ?? []).map((c) => c.name ?? "").filter(Boolean),
    badges: badges.slice(0, 3),
    href: `/phim/${slug}`,
  };
}

export async function fetchKkV1List(
  endpoint: string,
  limit = 12,
  page = 1
): Promise<MovieItem[]> {
  const sep = endpoint.includes("?") ? "&" : "?";
  const data = await fetchJsonWithCache<KkV1Response>(
    `https://phimapi.com/v1/api/${endpoint}${sep}page=${page}&limit=${limit}`,
    LIST_REVALIDATE_SEC
  );
  const items = data?.data?.items ?? [];
  const cdn = data?.data?.APP_DOMAIN_CDN_IMAGE
    ? `${data.data.APP_DOMAIN_CDN_IMAGE.replace(/\/+$/, "")}/`
    : KK_IMG_CDN;
  return items.map((item, idx) => mapKkItem(item, cdn, idx));
}

export async function fetchCatalogList(
  endpoint: string,
  page = 1
): Promise<MovieItem[]> {
  const safePage = Math.max(1, page);
  const p1 = safePage * 2 - 1;
  const p2 = safePage * 2;
  const sep = endpoint.includes("?") ? "&" : "?";

  const [kk1, kk2, vs] = await Promise.all([
    fetchKkV1List(endpoint, 24, p1),
    fetchKkV1List(endpoint, 24, p2),
    fetchJsonWithCache<KkV1Response>(
      `https://vsmov.com/api/v1/api/${endpoint}${sep}page=${safePage}&limit=24`,
      LIST_REVALIDATE_SEC
    ),
  ]);

  const vsItems = (vs?.data?.items ?? []).map((item, idx) =>
    mapKkItem(item, "https://nguon.vsphim.com/storage/images/", idx)
  );
  return dedupeMovies([...kk1, ...kk2, ...vsItems]);
}

export async function fetchLatestMoviesBatch(page = 1): Promise<MovieItem[]> {
  const safePage = Math.max(1, page);
  const [b1, b2] = await Promise.all([
    fetchLatestMovies(safePage * 2 - 1),
    fetchLatestMovies(safePage * 2),
  ]);
  return dedupeMovies([...b1, ...b2]);
}

export async function fetchFilteredCatalog(opts: {
  q?: string;
  type?: string;
  genre?: string;
  country?: string;
  year?: string;
  page?: number;
}): Promise<MovieItem[]> {
  const page = Math.max(1, opts.page ?? 1);
  if (opts.q?.trim()) {
    return searchLiveMovies(opts.q.trim(), 36);
  }
  const baseEndpoint = opts.type?.trim()
    ? `danh-sach/${opts.type.trim()}`
    : opts.genre?.trim()
      ? `the-loai/${opts.genre.trim()}`
      : opts.country?.trim()
        ? `quoc-gia/${opts.country.trim()}`
        : "";

  if (!baseEndpoint && !opts.year?.trim()) {
    return fetchLatestMoviesBatch(page);
  }

  const endpoint = baseEndpoint || "danh-sach/phim-bo";
  const params = new URLSearchParams();
  if (opts.genre?.trim() && !endpoint.startsWith("the-loai/")) {
    params.set("category", opts.genre.trim());
  }
  if (opts.country?.trim() && !endpoint.startsWith("quoc-gia/")) {
    params.set("country", opts.country.trim());
  }
  if (opts.year?.trim()) {
    params.set("year", opts.year.trim());
  }
  const qs = params.toString();
  const fullEndpoint = qs ? `${endpoint}?${qs}` : endpoint;
  return fetchCatalogList(fullEndpoint, page);
}

export async function fetchLatestMovies(page = 1): Promise<MovieItem[]> {
  const [kk, vs, nc] = await Promise.all([
    fetchJsonWithCache<KkLatestResponse>(
      `https://phimapi.com/danh-sach/phim-moi-cap-nhat?page=${page}`,
      LIST_REVALIDATE_SEC
    ),
    fetchJsonWithCache<VsmovListResponse>(
      `https://vsmov.com/api/danh-sach/phim-moi-cap-nhat?page=${page}`,
      LIST_REVALIDATE_SEC
    ),
    fetchJsonWithCache<NguonCListResponse>(
      `https://phim.nguonc.com/api/films/phim-moi-cap-nhat?page=${page}`,
      LIST_REVALIDATE_SEC
    ),
  ]);

  const kkItems = (kk?.items ?? []).map((item, idx) =>
    mapKkItem(item, KK_IMG_CDN, idx)
  );
  const vsCdn = vs?.pathImage
    ? `${vs.pathImage.replace(/\/+$/, "")}/`
    : "https://nguon.vsphim.com/storage/images/";
  const vsItems = (vs?.items ?? []).map((item, idx) =>
    mapKkItem(item, vsCdn, idx)
  );
  const ncItems: MovieItem[] = (nc?.items ?? []).map((item, idx) => ({
    id: `nc-${item.slug ?? idx}`,
    slug: item.slug ?? `phim-${idx}`,
    title: item.name ?? "Phim mới",
    originalTitle: item.original_name ?? "",
    image: item.thumb_url ?? item.poster_url ?? "",
    poster: item.poster_url ?? item.thumb_url ?? "",
    year: "",
    quality: item.quality ?? "FHD",
    episode: item.current_episode ?? "Full",
    audio: item.language ?? "Vietsub",
    badges: [item.current_episode || "Full", item.language || "Vietsub"],
    href: `/phim/${item.slug ?? ""}`,
  }));

  return dedupeMovies([...kkItems, ...vsItems, ...ncItems]).slice(0, 24);
}

interface KkOphimDetailResponse {
  status?: boolean | string;
  movie?: {
    _id?: string;
    name?: string;
    origin_name?: string;
    slug?: string;
    thumb_url?: string;
    poster_url?: string;
    year?: number | string;
    quality?: string;
    lang?: string;
    time?: string;
    content?: string;
    episode_current?: string;
    tmdb?: { vote_average?: number };
    category?: Array<{ name?: string }>;
    country?: Array<{ name?: string }>;
  };
  episodes?: Array<{
    server_name?: string;
    server_data?: Array<{
      name?: string;
      slug?: string;
      link_m3u8?: string;
      link_embed?: string;
    }>;
  }>;
}

interface NguonCDetailResponse {
  status?: string;
  movie?: {
    id?: string;
    name?: string;
    original_name?: string;
    slug?: string;
    thumb_url?: string;
    poster_url?: string;
    quality?: string;
    language?: string;
    time?: string;
    description?: string;
    current_episode?: string;
    episodes?: Array<{
      server_name?: string;
      items?: Array<{
        name?: string;
        slug?: string;
        m3u8?: string;
        embed?: string;
      }>;
    }>;
  };
}

function normalizeKkOphimServers(
  provider: "KKPhim" | "OPhim" | "VSMov",
  data: KkOphimDetailResponse | null
): MovieSourceServer[] {
  if (!data?.episodes || !Array.isArray(data.episodes)) return [];
  const servers: MovieSourceServer[] = [];
  for (let i = 0; i < data.episodes.length; i += 1) {
    const srv = data.episodes[i];
    const items = (srv.server_data ?? [])
      .filter((ep) => Boolean(ep.link_m3u8 || ep.link_embed))
      .map((ep, idx) => ({
        name: ep.name?.trim() || `Tập ${idx + 1}`,
        slug: ep.slug?.trim() || `tap-${idx + 1}`,
        m3u8: ep.link_m3u8?.trim() || undefined,
        embed: ep.link_embed?.trim() || undefined,
      }));
    if (items.length > 0) {
      servers.push({
        id: `${provider.toLowerCase()}-${i}`,
        provider,
        serverName: `${provider} · ${srv.server_name?.trim() || `Server #${i + 1}`}`,
        episodes: items,
      });
    }
  }
  return servers;
}

function normalizeNguonCServers(
  data: NguonCDetailResponse | null
): MovieSourceServer[] {
  const rawServers = data?.movie?.episodes;
  if (!rawServers || !Array.isArray(rawServers)) return [];
  const servers: MovieSourceServer[] = [];
  for (let i = 0; i < rawServers.length; i += 1) {
    const srv = rawServers[i];
    const items = (srv.items ?? [])
      .filter((ep) => Boolean(ep.m3u8 || ep.embed))
      .map((ep, idx) => ({
        name: ep.name?.trim() || `Tập ${idx + 1}`,
        slug: ep.slug?.trim() || `tap-${idx + 1}`,
        m3u8: ep.m3u8?.trim() || undefined,
        embed: ep.embed?.trim() || undefined,
      }));
    if (items.length > 0) {
      servers.push({
        id: `nguonc-${i}`,
        provider: "NguonC",
        serverName: `NguonC (Dự phòng) · ${srv.server_name?.trim() || `Server #${i + 1}`}`,
        episodes: items,
      });
    }
  }
  return servers;
}

export async function fetchMovieSourcesBySlug(
  slug: string
): Promise<MovieSourcesResult> {
  const cleanSlug = encodeURIComponent(slug.trim());

  const [kkData, ophimData, nguoncData, vsmovData] = await Promise.all([
    fetchJsonWithCache<KkOphimDetailResponse>(
      `https://phimapi.com/phim/${cleanSlug}`,
      DETAIL_REVALIDATE_SEC
    ),
    fetchJsonWithCache<KkOphimDetailResponse>(
      `https://ophim1.com/phim/${cleanSlug}`,
      DETAIL_REVALIDATE_SEC
    ),
    fetchJsonWithCache<NguonCDetailResponse>(
      `https://phim.nguonc.com/api/film/${cleanSlug}`,
      DETAIL_REVALIDATE_SEC
    ),
    fetchJsonWithCache<KkOphimDetailResponse>(
      `https://vsmov.com/api/phim/${cleanSlug}`,
      DETAIL_REVALIDATE_SEC
    ),
  ]);

  const servers = [
    ...normalizeKkOphimServers("KKPhim", kkData),
    ...normalizeKkOphimServers("OPhim", ophimData),
    ...normalizeNguonCServers(nguoncData),
    ...normalizeKkOphimServers("VSMov", vsmovData),
  ];

  const remoteMovie = kkData?.movie ?? ophimData?.movie ?? vsmovData?.movie;
  const ncMovie = nguoncData?.movie;

  let movie: MovieItem | null = null;
  if (remoteMovie?.name) {
    const thumb = resolveImageUrl(remoteMovie.thumb_url);
    const poster = resolveImageUrl(remoteMovie.poster_url);
    const badges = [
      remoteMovie.episode_current,
      remoteMovie.quality,
      remoteMovie.lang,
    ].filter((x): x is string => Boolean(x));

    movie = {
      id: remoteMovie._id ?? slug,
      slug,
      title: remoteMovie.name,
      originalTitle: remoteMovie.origin_name ?? "",
      image: thumb || poster,
      poster: poster || thumb,
      year: String(remoteMovie.year ?? ""),
      quality: remoteMovie.quality ?? "HD",
      episode: remoteMovie.episode_current ?? "Full",
      audio: remoteMovie.lang ?? "Vietsub",
      duration: remoteMovie.time,
      country: remoteMovie.country?.[0]?.name,
      rating: remoteMovie.tmdb?.vote_average
        ? remoteMovie.tmdb.vote_average.toFixed(1)
        : undefined,
      genres: (remoteMovie.category ?? []).map((c) => c.name ?? "").filter(Boolean),
      badges: badges.length > 0 ? badges : ["HD", "Vietsub"],
      synopsis: remoteMovie.content?.replace(/<[^>]+>/g, "").trim() || "",
      episodesCount: Math.max(...servers.map((s) => s.episodes.length), 1),
      href: `/phim/${slug}`,
    };
  } else if (ncMovie?.name) {
    const badges = [ncMovie.current_episode, ncMovie.quality, ncMovie.language].filter(
      (x): x is string => Boolean(x)
    );
    movie = {
      id: ncMovie.id ?? slug,
      slug,
      title: ncMovie.name,
      originalTitle: ncMovie.original_name ?? "",
      image: ncMovie.thumb_url ?? ncMovie.poster_url ?? "",
      poster: ncMovie.poster_url ?? ncMovie.thumb_url ?? "",
      year: "",
      quality: ncMovie.quality ?? "HD",
      episode: ncMovie.current_episode ?? "Full",
      audio: ncMovie.language ?? "Vietsub",
      duration: ncMovie.time,
      badges: badges.length > 0 ? badges : ["HD", "Vietsub"],
      synopsis: ncMovie.description?.replace(/<[^>]+>/g, "").trim() || "",
      episodesCount: Math.max(...servers.map((s) => s.episodes.length), 1),
      href: `/phim/${slug}`,
    };
  }

  return {
    slug,
    movie,
    servers,
    fetchedAt: new Date().toISOString(),
    activeProviders: Array.from(new Set(servers.map((s) => s.provider))),
  };
}

export async function searchLiveMovies(
  keyword: string,
  limit = 12
): Promise<MovieItem[]> {
  const q = keyword.trim();
  if (!q) return [];

  const [kkRes, ncRes, vsRes] = await Promise.all([
    fetchJsonWithCache<KkV1Response>(
      `https://phimapi.com/v1/api/tim-kiem?keyword=${encodeURIComponent(q)}&limit=${limit}`,
      120
    ),
    fetchJsonWithCache<NguonCListResponse>(
      `https://phim.nguonc.com/api/films/search?keyword=${encodeURIComponent(q)}`,
      120
    ),
    fetchJsonWithCache<VsmovListResponse>(
      `https://vsmov.com/api/tim-kiem?keyword=${encodeURIComponent(q)}&limit=${limit}`,
      120
    ),
  ]);

  const cdn = kkRes?.data?.APP_DOMAIN_CDN_IMAGE
    ? `${kkRes.data.APP_DOMAIN_CDN_IMAGE.replace(/\/+$/, "")}/`
    : KK_IMG_CDN;
  const vsCdn = vsRes?.pathImage
    ? `${vsRes.pathImage.replace(/\/+$/, "")}/`
    : "https://nguon.vsphim.com/storage/images/";

  const kkItems = (kkRes?.data?.items ?? []).map((item, idx) =>
    mapKkItem(item, cdn, idx)
  );
  const vsItems = (vsRes?.items ?? []).map((item, idx) =>
    mapKkItem(item, vsCdn, idx)
  );
  const ncItems: MovieItem[] = (ncRes?.items ?? []).map((item, idx) => ({
    id: `nc-${item.slug ?? idx}`,
    slug: item.slug ?? `phim-${idx}`,
    title: item.name ?? item.slug ?? "Phim",
    originalTitle: item.original_name ?? "",
    image: item.thumb_url ?? item.poster_url ?? "",
    poster: item.poster_url ?? item.thumb_url ?? "",
    year: "",
    quality: item.quality ?? "HD",
    episode: item.current_episode ?? "Full",
    audio: item.language ?? "Vietsub",
    badges: [item.current_episode || "Full", item.language || "Vietsub"],
    href: `/phim/${item.slug ?? ""}`,
  }));

  return dedupeMovies([...kkItems, ...vsItems, ...ncItems]).slice(0, limit);
}

export async function fetchHomeCatalog(): Promise<HomeCatalogData> {
  const [
    latestMovies,
    singleMovies,
    seriesMovies,
    animeMovies,
    tvShows,
    koreanMovies,
    chineseMovies,
    vietnameseMovies,
  ] = await Promise.all([
    fetchLatestMoviesBatch(1),
    fetchKkV1List("danh-sach/phim-le", 24, 1),
    fetchKkV1List("danh-sach/phim-bo", 24, 1),
    fetchKkV1List("danh-sach/hoat-hinh", 24, 1),
    fetchKkV1List("danh-sach/tv-shows", 24, 1),
    fetchKkV1List("quoc-gia/han-quoc", 24, 1),
    fetchKkV1List("quoc-gia/trung-quoc", 24, 1),
    fetchKkV1List("quoc-gia/viet-nam", 24, 1),
  ]);

  const settings: Record<string, string> = {};
  const supabase = createSupabasePublicClient();
  if (supabase) {
    const { data: rows } = await supabase
      .from("site_settings")
      .select("key, value");
    for (const r of rows ?? []) {
      settings[r.key] = r.value;
    }
  }
  let pinnedSlugs: string[] = [];
  try {
    pinnedSlugs = JSON.parse(settings.pinned_hero_slugs || "[]") as string[];
  } catch {
    pinnedSlugs = [];
  }

  // Build Hero Slides from Admin-pinned slugs first, then latest real movies
  const heroCandidates: MovieItem[] = [];
  if (pinnedSlugs.length > 0) {
    const pinnedDetails = await Promise.all(
      pinnedSlugs.slice(0, 5).map((s) => fetchMovieSourcesBySlug(s))
    );
    for (const d of pinnedDetails) {
      if (d.movie) heroCandidates.push(d.movie);
    }
  }

  const seenHero = new Set(heroCandidates.map((m) => m.slug));
  for (const m of latestMovies) {
    if (heroCandidates.length >= 8) break;
    if (!seenHero.has(m.slug)) {
      seenHero.add(m.slug);
      heroCandidates.push(m);
    }
  }

  const heroSlides: HeroSlide[] = heroCandidates.map((m) => ({
    id: m.id,
    slug: m.slug,
    title: m.title,
    originalTitle: m.originalTitle || m.title,
    backdrop: m.image || m.poster || "",
    poster: m.poster || m.image || "",
    year: m.year || "2026",
    quality: m.quality || "FHD",
    audio: m.audio || "Vietsub",
    episode: m.episode || "Full",
    genres: m.genres?.length ? m.genres.slice(0, 3) : ["Phim Mới"],
    synopsis:
      m.synopsis ||
      `${m.title} (${m.originalTitle || m.year}) — Xem phim trực tuyến chất lượng cao trên PhimMoi với đa nguồn phát dự phòng KKPhim, OPhim & NguonC.`,
    href: `/phim/${m.slug}`,
  }));

  return {
    heroSlides,
    latestMovies,
    singleMovies,
    seriesMovies,
    animeMovies,
    tvShows,
    koreanMovies,
    chineseMovies,
    vietnameseMovies,
    adBannerText: settings.ad_banner_text || "",
    adBannerHref: settings.ad_banner_href || "",
  };
}

interface OtruyenResponse {
  data?: {
    APP_DOMAIN_CDN_IMAGE?: string;
    items?: Array<{
      _id?: string;
      name?: string;
      slug?: string;
      status?: string;
      thumb_url?: string;
      category?: Array<{ name?: string }>;
      chaptersLatest?: Array<{ chapter_name?: string }>;
    }>;
  };
}

export async function fetchOtruyenManga(): Promise<MangaItem[]> {
  const res = await fetchJsonWithCache<OtruyenResponse>(
    "https://otruyenapi.com/v1/api/home",
    LIST_REVALIDATE_SEC
  );
  const cdn = res?.data?.APP_DOMAIN_CDN_IMAGE || "https://img.otruyenapi.com";
  return (res?.data?.items ?? []).slice(0, 24).map((item, idx) => ({
    id: item._id ?? `manga-${idx}`,
    slug: item.slug ?? `truyen-${idx}`,
    name: item.name ?? "Truyện mới",
    thumb: item.thumb_url
      ? `${cdn.replace(/\/+$/, "")}/uploads/comics/${item.thumb_url.replace(/^\/+/, "")}`
      : "",
    status: item.status ?? "ongoing",
    categories: (item.category ?? []).map((c) => c.name ?? "").filter(Boolean),
    latestChapter: item.chaptersLatest?.[0]?.chapter_name
      ? `Chương ${item.chaptersLatest[0].chapter_name}`
      : "Đang cập nhật",
  }));
}
