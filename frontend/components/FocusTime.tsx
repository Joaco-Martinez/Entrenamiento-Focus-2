"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Play } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

const api = "/products/focus-time";
const path = "/recursos/focus-time";
const targets = {
  mac: "Mac Universal · VST3 y AU",
  windows: "Windows x64 · VST3",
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
      setPlatforms(Object.keys(targets));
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
          Subí los ZIP originales de la versión 0.4.0. Al publicar el primero, la ficha aparece en Productos. Para retirar la ficha sin borrar archivos, ocultá todas las plataformas.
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
              {label}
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
                  {hidden.includes(key) ? "Volver a mostrar" : "Ocultar"}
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
                    Publicar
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
  const downloads = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {Object.entries(targets)
          .filter(([k]) => platforms.includes(k))
          .map(([key, label]) => (
            <a
              className={button}
              key={key}
              href={process.env.NEXT_PUBLIC_API_URL + api + "/download/" + key}
            >
              <ArrowDownToLine size={16} />
              {label}
            </a>
          ))}
      </div>
      <p className="text-sm text-white/65">
        {platforms.length
          ? "Instaladores sin firma digital. El sistema puede mostrar una advertencia o bloquear la instalación."
          : "Descargas temporalmente suspendidas."}
      </p>
      {platforms.includes("windows") && (
        <p className="text-sm text-white/65">
          Windows está en prueba. Falta validar la instalación en un DAW.
        </p>
      )}
    </div>
  );
  if (account)
    return (
      <article className="mb-5 rounded-xl border border-[#edc77f]/30 p-5">
        <h3 className="mb-3 text-lg font-bold">Focus Time · 0.4.0</h3>
        {downloads}
      </article>
    );
  return (
    <article className="grid items-center gap-7 overflow-hidden rounded-3xl border border-[#edc77f]/25 bg-[radial-gradient(ellipse_at_top_left,#423424,#101012_60%)] p-4 text-white md:grid-cols-2 md:p-9">
      <Cover />
      <div className="space-y-4">
        <div className="text-xs font-bold uppercase tracking-widest text-[#edc77f]">
          Plugin gratuito　/　0.4.0
        </div>
        {catalog ? (
          <h2 className="text-4xl font-bold">Focus Time</h2>
        ) : (
          <h1 className="text-5xl font-bold">Focus Time</h1>
        )}
        <p className="text-white/85">
          ¿Cuánto tiempo le dedicás a cada mezcla? Medí tus horas de trabajo y
          descubrí cuánto ganás por hora según el total que cobraste.
        </p>
        {!catalog && (
          <p className="text-sm leading-relaxed text-white/70">
            Organizá tus descansos con Pomodoro, usá el reloj flotante y
            consultá el historial. El contador se pausa después de dos minutos
            sin actividad detectada. Guardá el proyecto para retomar donde
            quedaste.
          </p>
        )}
        {!owned && (
          <p className="text-sm text-[#edc77f]">
            {Object.entries(targets)
              .filter(([k]) => platforms.includes(k))
              .map(([, label]) => label)
              .join("  /  ")}
          </p>
        )}
        {catalog ? (
          <Link className={button} href={path}>
            Ver plugin gratis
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
            Obtener gratis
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
            {busy ? "Guardando…" : "Obtener gratis"}
          </button>
        ) : (
          <>
            <p className="text-sm">
              Ingresá o creá una cuenta para guardarlo en Mis productos. Sin
              tarjeta.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link className={button} href={"/login?redirect=" + path}>
                Iniciar sesión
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
