"use client";

import { useRef, useState } from "react";
import type { HomeCatalogData } from "@/lib/movie-api";
import { AdBannerSlot } from "./AdBannerSlot";
import { AuraFlixChrome } from "./AuraFlixChrome";
import { HeroSpotlight } from "./HeroSpotlight";
import { MovieSections } from "./MovieSections";

export function AuraFlixShell({ catalog }: { catalog: HomeCatalogData }) {
  const openLoginRef = useRef<() => void>(() => {});
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  return (
    <AuraFlixChrome
      onOpenLoginExternal={(fn) => {
        openLoginRef.current = fn;
      }}
      onAuthChange={setIsLoggedIn}
    >
      <HeroSpotlight slides={catalog.heroSlides} />
      <AdBannerSlot placement="home-banner" className="af-section-frame mt-6" />
      <MovieSections
        catalog={catalog}
        onOpenLogin={() => openLoginRef.current()}
        isLoggedIn={isLoggedIn}
      />
    </AuraFlixChrome>
  );
}
