import Image from "next/image";
import { gearItems, tracks, parseTrackSample, type TrackSample, budgetTrackLinks, profileBio, profilePortrait } from "@/lib/matias-profile";
import type { BudgetImagePosition } from "@/services/budgets.service";

function cropStyle(position?: BudgetImagePosition) {
  if (!position) return undefined;
  const anchor = position.x + "% " + position.y + "%";
  return { objectPosition: anchor, transformOrigin: anchor, transform: "scale(" + position.zoom + ")" };
}

export function MatiasIntro({ budgetTitle, portrait = profilePortrait, bio = profileBio, position }: {
  budgetTitle?: string; portrait?: string; bio?: string; position?: BudgetImagePosition;
}) {
  return (
    <section className="grid min-h-[calc(100dvh-64px)] grid-cols-1 overflow-hidden border-b border-[#3a3a36] md:grid-cols-2">
        <div className={"relative z-10 flex flex-col justify-center px-6 py-16 md:py-20 md:pr-12 " + (budgetTitle ? "md:pl-16 xl:pl-32" : "md:pl-[380px]") }>
          {budgetTitle && <p className="mb-5 text-sm font-semibold text-[#c8a84b]">{budgetTitle}</p>}
          <h1 className="text-[44px] font-extrabold leading-[1.05] tracking-tight text-[#f0ede6] sm:text-[64px] lg:text-[80px]">
            Matias
            <br />
            <span className="font-normal text-[#c8a84b]">Ledesma</span>
          </h1>

          <p className="mt-8 max-w-[440px] text-[11px] lg:text-[13px] uppercase tracking-[0.24em] text-[#888880]">
            Mix · Mastering · Córdoba, ARG
          </p>

          <div className="mt-10 max-w-[440px] space-y-6 text-[16px] lg:text-[20px] leading-[1.85] text-[#d4cfc0]">
            {bio === profileBio ? <>
            <p>
              Empecé como músico y eso me enseñó algo que solo te lo da estar
              de ese lado:
              <br />
              <strong className="font-medium text-[#c8a84b]">
                entender qué siente el artista.
              </strong>
            </p>

            <p>
              Con más de 15 años especializándome en{" "}
              <strong className="font-medium text-[#c8a84b]">
                mezcla y mastering
              </strong>
              , combino fundamentos técnicos con decisiones artísticas para que
              el resultado final suene exactamente como tiene que sonar.
            </p>
            </> : <p className="whitespace-pre-line">{bio.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
              part.startsWith("**") && part.endsWith("**") && part.length > 4
                ? <strong key={index} className="font-bold text-[#c8a84b]">{part.slice(2, -2)}</strong>
                : part
            )}</p>}
          </div>
          {budgetTitle && <a href="#servicios" className="mt-8 w-fit rounded-full border border-[#c8a84b] px-5 py-2 text-sm text-[#e8cb77] hover:bg-white/10">Ver servicios y precios ↓</a>}
        </div>

        <div className="relative min-h-[420px] overflow-hidden bg-[#181816] md:min-h-full">
          {portrait && <Image fill priority unoptimized={portrait !== profilePortrait}
            src={portrait}
            style={cropStyle(position)}
            alt="Matias Ledesma"
            sizes="(max-width: 768px) 100vw, 50vw"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-80"
          />}

          <div className="absolute inset-0 bg-[#111110]/35" />

          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(200,168,75,0.08)_0%,transparent_60%)]" />

          <div className="absolute inset-0 opacity-60">
            <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent,transparent_59px,rgba(200,168,75,0.045)_59px,rgba(200,168,75,0.045)_60px)]" />
            <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_59px,rgba(200,168,75,0.045)_59px,rgba(200,168,75,0.045)_60px)]" />
          </div>

          <div className="absolute left-0 top-0 h-full w-px bg-gradient-to-b from-transparent via-[#c8a84b] to-transparent opacity-40" />
        </div>
      </section>
  );
}

export function MatiasGear({ photos, positions }: { photos?: string[]; positions?: Record<string, BudgetImagePosition> }) {
  return (
    <section
        id="equipos"
        className="mx-auto max-w-[1180px] px-6 py-20 sm:px-10 md:py-28 lg:px-12"
      >
        <h2 className="text-[44px] font-light leading-[1.05] tracking-[-0.02em] text-[#f0ede6] md:text-[62px]">
          Equipos
          <br />
          <span className="text-[#c8a84b]">utilizados</span>
        </h2>

        <div className="mt-12 grid grid-cols-2 gap-[3px] md:grid-cols-4">
          {gearItems.map((item, i) => (
            <article
              key={`${item.brand}-${item.name}`}
              className="group overflow-hidden border border-[#7a6429]/50"
            >
              <div className="flex aspect-square items-center justify-center overflow-hidden bg-[#111110] p-1">
                <div className="relative h-full w-full transition duration-300 group-hover:scale-[1.05] motion-reduce:transform-none">
                  {(photos?.[i] ?? item.image) && <Image fill unoptimized={Boolean(photos?.[i] && photos[i] !== item.image)}
                    src={photos?.[i] ?? item.image}
                    style={cropStyle(positions?.["gear" + i])}
                    alt={item.alt}
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="absolute inset-0 h-full w-full object-contain"
                  />}
                </div>
              </div>

              <div className="flex flex-col gap-1 bg-[#c8a84b] px-3 py-2 md:px-4">
                <span className="text-[8px] uppercase tracking-[0.18em] text-[#111110]/55 md:text-[9px] lg:text-[13px]">
                  {item.brand}
                </span>

                <span className="text-[15px] font-semibold leading-[1.05] text-[#111110] md:text-[17px] lg:text-[20px]">
                  {item.name}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
  );
}

export function SamplePlayer({ sample, title }: { sample: TrackSample; title: string }) {
  if (sample.provider === "youtube") {
    return (
      <iframe
        title={title}
        src={`https://www.youtube-nocookie.com/embed/${sample.id}?playsinline=1`}
        className="block aspect-video min-h-[200px] w-full rounded-xl border-0 bg-black"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        loading="lazy"
      />
    );
  }
  return (
    <iframe
      title={title}
      src={`https://open.spotify.com/embed/track/${sample.id}?utm_source=generator&theme=0`}
      width="100%"
      height="152"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
      className="block w-full rounded-xl"
      style={{ border: 0 }}
    />
  );
}

export function MatiasTracks({ links }: { links?: string[] }) {
  const urls = budgetTrackLinks(links);
  return (
    <section
        id="trabajos"
        className="border-y border-[#c8a84b]/10 bg-[#181816] px-6 py-20 sm:px-10 md:py-24 lg:px-12"
      >
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-12">
            <div className="mb-8 flex items-center gap-4 text-[11px] lg:text-[20px] uppercase tracking-[0.3em] text-[#c8a84b]">
              Discografía
              <span className="h-px w-40 max-w-[160px] bg-gradient-to-r from-[#7a6429] to-transparent" />
            </div>

            <h2 className="text-[44px] font-light leading-[1.05] tracking-[-0.02em] text-[#f0ede6] md:text-[62px]">
              Trabajos
              <br />
              <span className="text-[#c8a84b]">recientes</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tracks.map((track, i) => {
              const sample = parseTrackSample(urls[i]) ?? { provider: "spotify", id: track.spotifyId } as const;
              return (
                <article
                  key={i}
                  className="overflow-hidden rounded-xl border border-white/10 bg-black/40"
                >
                  <SamplePlayer sample={sample} title={sample.id === track.spotifyId ? [track.artist, track.title].filter(Boolean).join(" - ") : "Canción de muestra " + (i + 1)} />
                </article>
              );
            })}
          </div>
        </div>
      </section>
  );
}
