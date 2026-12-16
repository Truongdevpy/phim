import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve("public/sites/auraflix");
fs.mkdirSync(OUT_DIR, { recursive: true });

const ASSETS = [
  // Hero Backdrops & Logos
  ["hero-trai-buon-nguoi-bg.webp", "https://wsrv.nl/?url=https%3A%2F%2Fcdn.upanhlaylink.com%2Fi%2F2s5o3cC4.png&w=1920&output=webp&q=85"],
  ["hero-trai-buon-nguoi-logo.png", "https://cdn.upanhlaylink.com/i/gkOISYMi.png"],
  ["hero-conan-2026-bg.webp", "https://www.conan-movie.jp/2026/img/home2/mv.webp"],
  ["hero-conan-2026-logo.png", "https://cdn.upanhlaylink.com/i/6jFMkIZL.png"],
  ["hero-godzilla-bg.webp", "https://wsrv.nl/?url=https%3A%2F%2Fcdn.upanhlaylink.com%2Fi%2FQrELWDrV.png&w=1920&output=webp&q=85"],
  ["hero-godzilla-logo.png", "https://image.tmdb.org/t/p/w500/ZTdXcNhEyB5mVaJgJUOl5SjXn3.png"],
  ["hero-nghi-pham-logo.png", "https://image.tmdb.org/t/p/w500/e4PFz0r4GlFX4WOhFm0RpI9CgdM.png"],

  // Exclusive Landscape 16:9
  ["ex-godzilla.webp", "https://wsrv.nl/?url=https%3A%2F%2Fcdn.upanhlaylink.com%2Fi%2FQrELWDrV.png&w=800&output=webp&q=85"],
  ["ex-chiikawa.webp", "https://wsrv.nl/?url=https%3A%2F%2Fcdn.upanhlaylink.com%2Fi%2FdlFPl8F7.png&w=800&output=webp&q=85"],
  ["ex-zero-meets-hero.webp", "https://wsrv.nl/?url=https%3A%2F%2Fcdn.upanhlaylink.com%2Fi%2FxbQW6F0v.png&w=800&output=webp&q=85"],
  ["ex-conan-series.webp", "https://wsrv.nl/?url=https%3A%2F%2Fcdn.phototourl.com%2Fmember%2F2026-10-04-0641b462-ae0d-4fa3-a8b2-53fe13b674da.png&w=800&output=webp&q=85"],
  ["ex-conan-classic.jpg", "https://phimimg.com/upload/vod/20240310-1/2a39971cc29c2802259b918eb437a45b.jpg"],

  // YANHH3D Portrait 2:3
  ["yanhh-thon-phe.png", "https://yanhh3d.you/storage/movies/thon-phe-tinh-khong-1794217655.png"],
  ["yanhh-tien-nghich.jpg", "https://image.tmdb.org/t/p/w500/4BRXxNUYMSrqoquFzahq4ZOBlhZ.jpg"],
  ["yanhh-gia-thien.jpg", "https://yanhh3d.you/storage/movies/gia-thien-1782129259.jpg"],
  ["yanhh-nhat-niem.jpg", "https://yanhh3d.you/storage/movies/nhat-niem-vinh-hang-full-1784692050.jpg"],
  ["yanhh-luyen-khi.jpg", "https://yanhh3d.you/storage/movies/luyen-khi-muoi-van-nam-1737639036.jpg"],

  // SIEUTAMPHIM Portrait 2:3
  ["stp-pokemon-s13.webp", "https://get.sieutamphim.site/wp-content/themes/sieutamphim/assets/posters/tv-series-pokemon-s13-kim-cuong-va-ngoc-trai-ace-long-tieng.webp?v=179110933"],

  // Phim Han Quoc 16:9
  ["kr-signal-2.webp", "https://phimimg.com/uploads/movies/20261215/signal-phan-2-thumb-2.webp"],
  ["kr-sacred-jewel.webp", "https://phimimg.com/uploads/movies/20261213/vien-ngoc-cua-than-thumb-2.webp"],
  ["kr-tantara.webp", "https://phimimg.com/uploads/movies/20261212/tantara-thumb-2.webp"],

  // Phim Trung Quoc 16:9
  ["cn-shanhai.webp", "https://phimimg.com/uploads/movies/20261215/shanhai-jihui-thumb.webp"],
  ["cn-melody.webp", "https://phimimg.com/uploads/movies/20261214/the-melody-of-love-thumb.webp"],

  // Phim Viet Nam 16:9
  ["vn-xom-nho.webp", "https://phimimg.com/uploads/movies/20261214/xom-nho-thumb.webp"],

  // TV Shows 16:9
  ["tv-mat-that-8.webp", "https://phimimg.com/uploads/movies/20261201/tron-thoat-khoi-mat-that-mua-8-thumb.webp"],
  ["tv-running-man.jpg", "https://phimimg.com/upload/vod/20241017-1/65a22ab2e96e79bfedf8ae96d955f72a.jpg"],
  ["tv-makeup-2.webp", "https://phimimg.com/uploads/movies/20261130/dau-truong-makeup-2-thumb.webp"],

  // Top 10 Posters & Tron Bo & 4K
  ["p-shanhai.webp", "https://phimimg.com/uploads/movies/20261215/shanhai-jihui-poster.webp"],
  ["p-haha-clowns.webp", "https://phimimg.com/uploads/movies/20261215/haha-you-clowns-poster.webp"],
  ["p-signal-2.webp", "https://phimimg.com/uploads/movies/20261215/signal-phan-2-poster-2.webp"],
  ["p-conan-movie1.webp", "https://phimimg.com/uploads/movies/20260801/tham-tu-lung-danh-conan-qua-bom-choc-troi-poster.webp"],
  ["p-bach-hoa-sat.jpg", "https://node-img-akm-cache.onflixcdn.com/img/tv/286506/season/1/poster"],
];

async function downloadOne([filename, url]) {
  const dest = path.join(OUT_DIR, filename);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return { filename, ok: false, status: res.status };
    const ct = res.headers.get("content-type") || "";
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 500 || ct.includes("text/html")) {
      return { filename, ok: false, status: `bad-content(${ct}, ${buf.length}B)` };
    }
    fs.writeFileSync(dest, buf);
    return { filename, ok: true, bytes: buf.length, ct };
  } catch (err) {
    return { filename, ok: false, status: String(err.message || err) };
  }
}

const results = await Promise.all(ASSETS.map(downloadOne));
const ok = results.filter((r) => r.ok);
const fail = results.filter((r) => !r.ok);
console.log(`Downloaded ${ok.length}/${results.length} assets`);
for (const r of ok) console.log(`  OK   ${r.filename} (${r.bytes} B, ${r.ct})`);
for (const r of fail) console.log(`  FAIL ${r.filename}: ${r.status}`);
