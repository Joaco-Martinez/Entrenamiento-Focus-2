export const gearItems = [
  {
    brand: "Empirical Labs",
    name: "Distressor",
    image: "/1.png",
    alt: "Empirical Labs Distressor",
  },
  {
    brand: "Manley",
    name: "Stereo Variable Mu",
    image: "/2.png",
    alt: "Manley Stereo Variable Mu",
  },
  {
    brand: "API",
    name: "2500",
    image: "/3.png",
    alt: "API 2500",
  },
  {
    brand: "Manley",
    name: "Massive Passive",
    image: "/4.png",
    alt: "Manley Massive Passive",
  },
  {
    brand: "Lynx Studio",
    name: "Aurora",
    image: "/5.png",
    alt: "Lynx Aurora",
  },
  {
    brand: "API",
    name: "Box Console",
    image: "/6.png",
    alt: "API Box Console",
  },
  {
    brand: "Sennheiser",
    name: "HD 600",
    image: "/7.png",
    alt: "Sennheiser HD 600",
  },
  {
    brand: "Eve Audio",
    name: "SC205",
    image: "/8.png",
    alt: "Eve Audio SC205",
  },
]

export const tracks = [
  {
    title: "Sin sentido",
    artist: "Yvngmax",
    spotifyId: "13zEy4B7Z35XQLS95BjDbe",
  },
  {
    title: "Cómo tu",
    artist: "Javvi",
    spotifyId: "3E3VcD9UEna4jZceSBcB69",
  },
  {
    title: "Castigo",
    artist: "Alvaro Blas",
    spotifyId: "2yTWfRKfqrNAmxO0grQmNh",
  },
  {
    title: "Kalikush",
    artist: "",
    spotifyId: "46WYni6GLecGcVCUqnhcSO",
  },
  {
    title: "Hace calor",
    artist: "",
    spotifyId: "7Mn4Oc8pjuFKpYQujlZOnu",
  },
  {
    title: "Cumbia TLD",
    artist: "",
    spotifyId: "7KsTiol2cveSpWp1qwQCNi",
  },
  {
    title: "Invicto",
    artist: "Javvi",
    spotifyId: "0Jspipggkoxk1UVlkluuVX",
  },
  {
    title: "Ese lado oscuro",
    artist: "",
    spotifyId: "2mOJH9KHtQUAqyuSYldsmV",
  },
]

export const profileBio = 'Empecé como músico y eso me enseñó algo que solo te lo da estar de ese lado: entender qué siente el artista.\n\nCon más de 12 años especializándome en mezcla y mastering, combino fundamentos técnicos con decisiones artísticas para que el resultado final suene exactamente como tiene que sonar.';
export const profilePortrait = "/Foto_sub_pagina_Mati.webp";

export type TrackSample = { provider: "youtube" | "spotify"; id: string };

export function parseTrackSample(link: string): TrackSample | undefined {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return;
  const path = url.pathname.replace(/\/$/, "");
  if (url.hostname === "open.spotify.com") {
    const id = path.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?track\/([a-zA-Z0-9]{22})$/i)?.[1];
    return id ? { provider: "spotify", id } : undefined;
  }
  let id;
  if (url.hostname === "youtu.be") {
    id = path.slice(1);
  } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(url.hostname)) {
    id = path === "/watch" ? url.searchParams.get("v") : path.match(/^\/(?:shorts|live|embed)\/([^/]+)$/)?.[1];
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? { provider: "youtube", id } : undefined;
}

export function budgetTrackLinks(saved?: string[]) {
  return tracks.map((track, i) => saved?.[i] ?? "https://open.spotify.com/track/" + track.spotifyId);
}
