import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Be_Vietnam_Pro, Inter, Montserrat, Nunito } from "next/font/google";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700", "800", "900"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin", "vietnamese"],
  weight: ["700", "800", "900"],
});

export const viewport: Viewport = {
  themeColor: "#14151c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "PhimMoi - Xem Phim Online Vietsub, Thuyết Minh HD 4K",
    template: "%s",
  },
  description:
    "PhimMoi - Nền tảng xem phim trực tuyến chất lượng cao Full HD, 4K Vietsub, Thuyết Minh, Lồng Tiếng cùng Trợ lý AI và Kênh Chat cộng đồng.",
  keywords: [
    "PhimMoi",
    "PhimMoi Cinema",
    "xem phim online",
    "phim vietsub",
    "phim thuyết minh",
    "phim hd 4k",
    "phim bộ hàn quốc",
    "phim trung quốc",
    "anime vietsub",
  ],
  alternates: {
    canonical: getSiteUrl(),
  },
  other: {
    "google-adsense-account": "ca-pub-4197596072689556",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PhimMoi",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "PhimMoi - Xem Phim Online Vietsub, Thuyết Minh HD 4K",
    description:
      "PhimMoi - Nền tảng xem phim trực tuyến chất lượng cao Full HD, 4K Vietsub, Thuyết Minh, Lồng Tiếng cùng Trợ lý AI và Kênh Chat cộng đồng.",
    siteName: "PhimMoi",
    type: "website",
    locale: "vi_VN",
    images: [{ url: "/icons/icon-512x512.png", width: 512, height: 512, alt: "PhimMoi" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PhimMoi - Xem Phim Online Vietsub, Thuyết Minh HD 4K",
    description:
      "PhimMoi - Xem phim trực tuyến chất lượng cao Full HD, 4K Vietsub, Thuyết Minh.",
    images: ["/icons/icon-512x512.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${beVietnamPro.variable} ${nunito.variable} ${inter.variable} ${montserrat.variable} dark layout-pc h-full antialiased`}
    >
      <body className="min-h-full bg-[#14151c] text-[#f3f4f6] font-sans selection:bg-[#9ea8ff]/30 selection:text-white overflow-x-hidden">
        {children}
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4197596072689556"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
