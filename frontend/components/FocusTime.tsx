"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownToLine, Play, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

const api = "/products/focus-time";
const path = "/recursos/focus-time";
const targets = {
  mac: "Mac Universal (Intel y Apple Silicon) · VST3 y AU",
  windows: "Windows x64 · VST3",
  aax: "AAX",
};
const button =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#edc77f] px-5 py-3 text-sm font-bold text-black hover:bg-[#ffdc9c] disabled:opacity-50";

function Cover() {
  return (
    <div
      aria-hidden
      className="rounded-2xl border border-white/10 bg-[#101114] p-4 shadow-2xl"
    >
      <div className="mb-4 flex items-center justify-between font-bold tracking-wide text-[#edc77f]">
        FOCUS TIME{" "}
        <span className="text-xs font-normal text-white/60">
          Float　 Historial
        </span>
      </div>
      <div className="rounded-xl bg-[#1d1e22] p-4">
        <div className="text-xs font-bold text-[#9edcc2]">
          TIEMPO DE TRABAJO
        </div>
        <div className="mt-2 flex items-center justify-between gap-1">
          <span className="text-3xl font-bold tabular-nums sm:text-4xl">
            02:30:00
          </span>
          <Play
            className="rounded-lg bg-[#edc77f] p-2 text-black"
            fill="currentColor"
            size={36}
          />
        </div>
      </div>
      <div className="mt-2 flex justify-between gap-2 rounded-xl bg-[#1d1e22] p-4 text-sm">
        <span>
          Total cobrado
          <br />
          USD 150,00
        </span>
        <span>
          Promedio por hora
          <br />
          <b className="text-[#edc77f]">USD 60,00</b>
        </span>
      </div>
      <div className="mt-2 flex justify-between rounded-xl bg-[#1d1e22] p-4 text-sm">
        Pomodoro <b className="text-[#edc77f]">Próxima pausa　12:30</b>
      </div>
    </div>
  );
}

export function FocusTime({
  view,
}: {
  view: "catalog" | "detail" | "account" | "admin" | "preview";
}) {
  const { isAuth, loading, user } = useAuth();
  const [platforms, setPlatforms] = useState<string[] | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const thanks = useRef<HTMLDialogElement>(null);
  const preview = view === "preview";
  function manage(rows: { platform: string; visible: boolean }[]) {
    setHidden(rows.filter((r) => !r.visible).map((r) => r.platform));
    setPlatforms(rows.map((r) => r.platform));
  }
  async function refresh() {
    manage(await apiFetch(api + "/manage"));
  }
  const [owned, setOwned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const admin = view === "admin",
    account = view === "account",
    catalog = view === "catalog";
  useEffect(() => {
    if (preview) {
      setPlatforms(["mac", "windows"]);
      return;
    }
    if (loading) return;
    let active = true;
    setOwned(false);
    setError("");
    Promise.all([
      apiFetch(api + (admin ? "/manage" : "/platforms")),
      isAuth && !catalog && !admin ? apiFetch(api + "/mine") : null,
    ])
      .then(([list, mine]) => {
        if (active) {
          if (admin) manage(list);
          else setPlatforms(list);
          setOwned(!!mine?.owned);
        }
      })
      .catch(() => {
        if (active)
          setError(
            "No se pudo consultar Focus Time. Volvé a cargar la página.",
          );
      });
    return () => {
      active = false;
    };
  }, [loading, isAuth, user?.id, catalog, admin, preview]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Volvé a intentarlo.");
    } finally {
      setBusy(false);
    }
  }
  function publish(key: string, file?: File) {
    if (
      !file &&
      !window.confirm(
        "¿Eliminar el ZIP del servidor? Para conservarlo usá Ocultar.",
      )
    )
      return;
    void run(async () => {
      const body = new FormData();
      if (file) body.append("zip", file);
      await apiFetch(api + "/publish/" + key, {
        method: file ? "POST" : "DELETE",
        body: file ? body : undefined,
      });
      await refresh();
    });
  }
  const warning = error ? (
    <p role="alert" className="text-sm text-red-300">
      {error}
    </p>
  ) : null;
  if (admin)
    return (
      <details className="rounded-2xl border border-white/15 p-5">
        <summary className="cursor-pointer font-semibold text-[#edc77f]">
          Focus Time · Publicar instaladores gratuitos
        </summary>
        <p className="my-3 text-sm">
          Subí el ZIP sin descomprimir. Para Mac Universal y Windows x64 usá los paquetes 0.9.0 con la guía PDF. También se aceptan los ZIP originales 0.4.0 de Mac y Windows. Al publicar el primero, la ficha aparece en Productos. Para retirar la ficha sin borrar archivos, ocultá todas las plataformas.
        </p>
        <div className="my-4">
          <p className="mb-2 text-sm text-white/70">
            Vista previa · Los botones de esta muestra están desactivados
          </p>
          <FocusTime view="preview" />
        </div>
        {platforms &&
          Object.entries(targets).map(([key, label]) => (
            <div
              key={key}
              className="my-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                {label}
                {key === "aax" && (
                  <p className="mt-1 text-xs text-white/70">
                    {!platforms.includes(key)
                      ? "ZIP de hasta 16 MB. Se guarda oculto hasta que lo publiques."
                      : hidden.includes(key)
                        ? "Oculto. Publicá solo el instalador firmado y probado."
                        : "Publicado"}
                  </p>
                )}
              </div>
              {platforms.includes(key) && (
                <button
                  className={button}
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await apiFetch(api + "/visibility/" + key, {
                        method: "POST",
                        body: JSON.stringify({ visible: hidden.includes(key) }),
                      });
                      await refresh();
                    })
                  }
                >
                  {hidden.includes(key) ? (key === "aax" ? "Publicar" : "Volver a mostrar") : "Ocultar"}
                </button>
              )}
              {platforms.includes(key) ? (
                <button
                  disabled={busy}
                  onClick={() => publish(key)}
                  className="underline"
                >
                  Eliminar ZIP
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const file = (
                      e.currentTarget.elements.namedItem(
                        "archive",
                      ) as HTMLInputElement
                    ).files?.[0];
                    if (key === "aax" && file && file.size > 16 * 1024 * 1024) {
                      setError("El ZIP de AAX supera los 16 MB.");
                      return;
                    }
                    if (file) publish(key, file);
                  }}
                >
                  <input
                    aria-label={label}
                    name="archive"
                    type="file"
                    required
                    accept=".zip"
                    className="max-w-full text-sm"
                  />
                  <button disabled={busy} className={button}>
                    {key === "aax" ? "Subir ZIP" : "Publicar"}
                  </button>
                </form>
              )}
            </div>
          ))}
        {warning}
      </details>
    );
  if ((account && !owned) || (catalog && !platforms?.length)) return null;
  if (!platforms) return warning || <p>Cargando Focus Time…</p>;
  if (!platforms.length && !account)
    return <p>Focus Time todavía no está disponible para descargar.</p>;
  async function download(key: string) {
    const response = await fetch(process.env.NEXT_PUBLIC_API_URL + api + "/download/" + key, {
      credentials: "include",
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("zip")) {
      throw new Error("No se pudo descargar el instalador. Actualizá la página y volvé a intentarlo.");
    }
    const zip = await response.blob();
    if (!zip.size) throw new Error("El archivo está vacío. Volvé a intentarlo.");
    const name = response.headers.get("content-disposition")?.match(/filename="([^"]+\.zip)"/i);
    const link = document.createElement("a");
    const url = URL.createObjectURL(zip);
    link.href = url;
    link.download = name?.[1] ?? "FocusTime-" + key + ".zip";
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    thanks.current?.showModal();
  }

  const downloads = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {Object.entries(targets)
          .filter(([k]) => platforms.includes(k))
          .map(([key, label]) => (
            <button
              type="button"
              className={button}
              key={key}
              disabled={busy}
              onClick={() => run(() => download(key))}
            >
              <ArrowDownToLine size={16} />
              {label}
            </button>
          ))}
      </div>
      {busy && <p role="status">Descargando instalador…</p>}
      {account && warning}
      <dialog
        ref={thanks}
        aria-label="¡Gracias por elegir Focus Time!"
        className="fixed inset-0 m-auto w-fit max-w-[96vw] border-0 bg-black p-0 text-white backdrop:bg-black/80"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <Image
          src="/focus-time-gracias.webp"
          width={941}
          height={1671}
          unoptimized
          className="block h-auto max-h-[94dvh] w-auto max-w-[96vw] object-contain"
          alt="¡Gracias por elegir Focus Time! Gratis por tiempo limitado. Si lo descargás ahora, tenés todas las funciones para siempre, sin suscripciones ni pagos. ¿Nos ayudás a compartirlo? Subí una historia utilizando Focus Time y etiquetanos. @mati.mixer y @knnoknno. Matías Ledesma y Franco Cano."
        />
        <button
          type="button"
          aria-label="Cerrar"
          className="absolute right-1 top-0 grid size-10 place-items-center rounded-full bg-black text-white hover:text-[#edc77f]"
          onClick={() => thanks.current?.close()}
        >
          <X size={20} />
        </button>
      </dialog>
      {!platforms.length && (
        <p className="text-sm text-white/65">Descargas temporalmente suspendidas.</p>
      )}
    </div>
  );
  if (account)
    return (
      <article className="mb-5 rounded-xl border border-[#edc77f]/30 p-5">
        <h3 className="mb-3 text-lg font-bold">Focus Time</h3>
        {downloads}
      </article>
    );
  return (
    <article className="grid items-center gap-7 overflow-hidden rounded-3xl border border-[#edc77f]/25 bg-[radial-gradient(ellipse_at_top_left,#423424,#101012_60%)] p-4 text-white md:grid-cols-2 md:p-9">
      <Cover />
      <div className="space-y-4">
        <div className="text-xs font-bold uppercase tracking-widest text-[#edc77f]">
          Plugin gratuito
        </div>
        {catalog ? (
          <>
            <h2 className="text-4xl font-bold">Focus Time</h2>
            <p className="text-white/85">
              ¿Cuánto tiempo le dedicás a cada mezcla? Llevá un control consciente
              de tu tiempo de trabajo y conocé la rentabilidad de cada proyecto.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-5xl font-bold">FOCUS TIME</h1>
            <p className="font-bold">Tu tiempo también tiene valor.</p>
            <p className="text-sm leading-relaxed text-white/85">
              Organizá tus sesiones de trabajo con el método Pomodoro y llevá un
              registro del tiempo dedicado a cada proyecto.
              <span className="mt-2 block text-[#edc77f] underline underline-offset-4">
                Desarrollado por Matías Ledesma y Franco Cano
              </span>
            </p>
          </>
        )}
        {!owned && (
          <p className={catalog ? "text-sm text-[#edc77f]" : "text-sm font-bold text-[#edc77f]"}>
            {Object.entries(targets)
              .filter(([k]) => platforms.includes(k))
              .map(([, label]) => label)
              .join(catalog ? "  /  " : " | ")}
          </p>
        )}
        {catalog ? (
          <Link className={button} href={path}>
            Obtener plugin gratis
          </Link>
        ) : owned ? (
          <>
            <Link className="block underline" href="/dashboard">
              Guardado en Mis productos
            </Link>
            {downloads}
          </>
        ) : preview ? (
          <button type="button" disabled className={button}>
            OBTENER GRATIS
          </button>
        ) : isAuth ? (
          <button
            className={button}
            disabled={busy}
            onClick={() =>
              run(async () => {
                await apiFetch(api + "/claim", { method: "POST" });
                setOwned(true);
              })
            }
          >
            {busy ? "Guardando…" : "OBTENER GRATIS"}
          </button>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-4">
              <Link className={button} href={"/login?redirect=" + path}>
                OBTENER GRATIS
              </Link>
              <Link className="underline" href={"/register?redirect=" + path}>
                Crear cuenta gratis
              </Link>
            </div>
          </>
        )}
        {warning}
      </div>
    </article>
  );
}
