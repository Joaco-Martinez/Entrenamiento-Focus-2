import { MatiasIntro, MatiasGear, MatiasTracks } from "@/components/MatiasProfileSections";

import type { BudgetContent } from "@/services/budgets.service";

export const dynamic = "force-dynamic";

async function readPublishedProfile(): Promise<Pick<BudgetContent, "profileBio" | "spotifyTrackLinks">> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (!apiUrl) return {};
  try {
    const response = await fetch(apiUrl + "/budgets/share/presupuestomati.mixer", {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return {};
    const { budget } = await response.json();
    return {
      profileBio: budget?.content?.profileBio,
      spotifyTrackLinks: budget?.content?.spotifyTrackLinks,
    };
  } catch {
    return {};
  }
}

export default async function MatiasLedesmaPage() {
  const { profileBio, spotifyTrackLinks } = await readPublishedProfile();
  return (
    <main className="min-h-screen overflow-hidden bg-[#111110] pt-16 text-[#f0ede6]">
      <MatiasIntro bio={profileBio} />
      <MatiasGear />
      <MatiasTracks links={spotifyTrackLinks} />

      <section className="border-b border-[#3a3a36] bg-[#181816] px-6 py-20 text-center md:px-12">
        <p className="mx-auto max-w-[850px] text-[19px] font-semibold leading-[1.5] text-[#f0ede6] md:text-[24px]">
          &quot;No se trata de lo que agregás — sino de lo que lográs que el
          oyente sienta sin saber por qué.&quot;
        </p>
      </section>

      <section
        id="contacto"
        className="mx-auto flex max-w-[1180px] flex-col gap-10 border-t border-[#3a3a36] px-6 py-20 sm:px-10 md:flex-row md:items-center md:justify-between md:py-28 lg:px-12"
      >
        <div>
          <div className="mb-8 flex items-center gap-4 text-[11px] lg:text-[20px] uppercase tracking-[0.3em] text-[#c8a84b]">
            Trabajemos
            <span className="h-px w-32 bg-gradient-to-r from-[#7a6429] to-transparent" />
          </div>

          <h2 className="text-[46px] font-light leading-none tracking-[-0.02em] text-[#f0ede6] md:text-[72px]">
            ¿Tenés un
            <br />
            <span className="text-[#c8a84b]">proyecto?</span>
          </h2>

          <p className="mt-6 max-w-[420px] text-[15px] lg:text-[20px] leading-[1.8] text-[#888880]">
            Trabajo con artistas y productores comprometidos con su música. Si
            llegaste hasta acá, probablemente seas uno.
          </p>
        </div>

        <a
          href="https://api.whatsapp.com/send?phone=543512289357&text=Hola%20Matias%2C%20me%20gustaría%20trabajar%20con%20vos!"
          className="group inline-flex shrink-0 items-center justify-center rounded-xl border border-[#c8a84b]/30 bg-[#111110] px-14 py-5 transition hover:bg-[#c8a84b]"
        >
          <span className="text-[16px] font-bold text-[#f0ede6] transition group-hover:text-[#111110]">
            Contacto →
          </span>
        </a>
      </section>

      <footer className="flex flex-col gap-3 border-t border-[#3a3a36] px-6 py-8 md:flex-row md:items-center md:justify-between md:px-12">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[#555550]">
          © 2025 Matias Ledesma · Córdoba, Argentina
        </p>

        <span className="text-[10px] uppercase tracking-[0.18em] text-[#7a6429]">
          Entrenamiento Focus ⚡
        </span>
      </footer>
    </main>
  )
}