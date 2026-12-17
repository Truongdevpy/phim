export interface MovieItem {
  id: string;
  slug: string;
  title: string;
  originalTitle: string;
  image: string;
  poster?: string;
  year: string;
  country?: string;
  duration?: string;
  quality?: string;
  episode?: string;
  episodesCount?: number;
  audio?: string;
  badges: string[];
  genres?: string[];
  rating?: string;
  meta?: string;
  synopsis?: string;
  href: string;
  rank?: number;
}

export interface HeroSlide {
  id: string;
  slug: string;
  title: string;
  originalTitle: string;
  backdrop: string;
  poster: string;
  year: string;
  quality: string;
  audio: string;
  episode: string;
  genres: string[];
  synopsis: string;
  href: string;
}

export interface TopicItem {
  id: string;
  title: string;
  color: string;
  href: string;
}

export const GENRE_MENU = [
  { label: "Hành Động", slug: "hanh-dong", href: "/the-loai/hanh-dong" },
  { label: "Tình Cảm", slug: "tinh-cam", href: "/the-loai/tinh-cam" },
  { label: "Hài Hước", slug: "hai-huoc", href: "/the-loai/hai-huoc" },
  { label: "Cổ Trang", slug: "co-trang", href: "/the-loai/co-trang" },
  { label: "Tâm Lý", slug: "tam-ly", href: "/the-loai/tam-ly" },
  { label: "Hình Sự", slug: "hinh-su", href: "/the-loai/hinh-su" },
  { label: "Chiến Tranh", slug: "chien-tranh", href: "/the-loai/chien-tranh" },
  { label: "Thể Thao", slug: "the-thao", href: "/the-loai/the-thao" },
  { label: "Võ Thuật", slug: "vo-thuat", href: "/the-loai/vo-thuat" },
  { label: "Viễn Tưởng", slug: "vien-tuong", href: "/the-loai/vien-tuong" },
  { label: "Phiêu Lưu", slug: "phieu-luu", href: "/the-loai/phieu-luu" },
  { label: "Khoa Học", slug: "khoa-hoc", href: "/the-loai/khoa-hoc" },
  { label: "Tài Liệu", slug: "tai-lieu", href: "/the-loai/tai-lieu" },
  { label: "Kinh Dị", slug: "kinh-di", href: "/the-loai/kinh-di" },
  { label: "Chính Kịch", slug: "chinh-kich", href: "/the-loai/chinh-kich" },
  { label: "Bí Ẩn", slug: "bi-an", href: "/the-loai/bi-an" },
  { label: "Hoạt Hình", slug: "hoat-hinh", href: "/danh-sach/hoat-hinh" },
  { label: "Phim AI Trung Quốc", slug: "phim-ai", href: "/danh-sach/phim-ai" },
  { label: "Xuyên Không", slug: "xuyen-khong", href: "/danh-sach/xuyen-khong" },
  { label: "Chuyển Thể Truyện", slug: "chuyen-the-truyen", href: "/danh-sach/chuyen-the-truyen" },
  { label: "Thần Thoại", slug: "than-thoai", href: "/the-loai/than-thoai" },
  { label: "Gia Đình", slug: "gia-dinh", href: "/the-loai/gia-dinh" },
  { label: "Âm Nhạc", slug: "am-nhac", href: "/the-loai/am-nhac" },
  { label: "Học Đường", slug: "hoc-duong", href: "/the-loai/hoc-duong" },
];

export const COUNTRY_MENU = [
  { label: "Hàn Quốc", slug: "han-quoc", href: "/quoc-gia/han-quoc" },
  { label: "Trung Quốc", slug: "trung-quoc", href: "/quoc-gia/trung-quoc" },
  { label: "Âu Mỹ", slug: "au-my", href: "/quoc-gia/au-my" },
  { label: "Nhật Bản", slug: "nhat-ban", href: "/quoc-gia/nhat-ban" },
  { label: "Thái Lan", slug: "thai-lan", href: "/quoc-gia/thai-lan" },
  { label: "Việt Nam", slug: "viet-nam", href: "/quoc-gia/viet-nam" },
  { label: "Hồng Kông", slug: "hong-kong", href: "/quoc-gia/hong-kong" },
  { label: "Đài Loan", slug: "dai-loan", href: "/quoc-gia/dai-loan" },
  { label: "Ấn Độ", slug: "an-do", href: "/quoc-gia/an-do" },
  { label: "Anh", slug: "anh", href: "/quoc-gia/anh" },
  { label: "Pháp", slug: "phap", href: "/quoc-gia/phap" },
  { label: "Đức", slug: "duc", href: "/quoc-gia/duc" },
  { label: "Canada", slug: "canada", href: "/quoc-gia/canada" },
  { label: "Tây Ban Nha", slug: "tay-ban-nha", href: "/quoc-gia/tay-ban-nha" },
  { label: "Thổ Nhĩ Kỳ", slug: "tho-nhi-ky", href: "/quoc-gia/tho-nhi-ky" },
];

export const MORE_MENU = [
  { label: "Phim AI Trung Quốc", href: "/danh-sach/phim-ai" },
  { label: "Xuyên Không & Trùng Sinh", href: "/danh-sach/xuyen-khong" },
  { label: "Phim Chuyển Thể Truyện", href: "/danh-sach/chuyen-the-truyen" },
  { label: "Đọc Truyện Tranh (Manga)", href: "/manga" },
  { label: "Phim Hoạt Hình", href: "/danh-sach/hoat-hinh" },
  { label: "Phim Lẻ Mới", href: "/danh-sach/phim-le" },
  { label: "Phim Bộ Mới", href: "/danh-sach/phim-bo" },
  { label: "TV Shows", href: "/danh-sach/tv-shows" },
  { label: "Xem Chung", href: "/xem-chung" },
  { label: "Thư Viện", href: "/thu-vien" },
  { label: "Duyệt Tìm", href: "/duyet-tim" },
];

export const TOPIC_CARDS: TopicItem[] = [
  { id: "k-drama", title: "K-Drama Hàn Quốc", color: "#be4d7b", href: "/quoc-gia/han-quoc" },
  { id: "c-historical", title: "Xuyên Không & Trùng Sinh", color: "#d17646", href: "/danh-sach/xuyen-khong" },
  { id: "ai-cn", title: "Phim AI Trung Quốc", color: "#3e926f", href: "/danh-sach/phim-ai" },
  { id: "anime", title: "Chuyển Thể Truyện & 3D", color: "#6c47e5", href: "/danh-sach/chuyen-the-truyen" },
];
