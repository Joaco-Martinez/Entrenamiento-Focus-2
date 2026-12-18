"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDownToLine, Play, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

const api = "/products/focus-time";
const path = "/recursos/focus-time";
const targets: Record<string, string> = {
  mac: "Mac Universal (Intel y Apple Silicon) · VST3 y AU",
  windows: "Windows x64 · VST3",
  "mac-app": "Mac Universal · Standalone",
  "windows-app": "Windows x64 · Standalone",
  aax: "AAX",
  ios: "iPhone / iOS",
  android: "Android",
};
const original = "/focus-time-gracias.webp";
const defaults = {
  badge: "Plugin gratuito",
  catalog: "¿Cuánto tiempo le dedicás a cada mezcla? Llevá un control consciente de tu tiempo de trabajo y conocé la rentabilidad de cada proyecto.",
  tagline: "Tu tiempo también tiene valor.",
  description: "Organizá tus sesiones de trabajo con el método Pomodoro y llevá un registro del tiempo dedicado a cada proyecto.",
  credits: "Desarrollado por Matías Ledesma y Franco Cano",
  catalogButton: "Obtener plugin gratis",
  claimButton: "OBTENER GRATIS",
  alt: "¡Gracias por elegir Focus Time! Gratis por tiempo limitado. Si lo descargás ahora, tenés todas las funciones para siempre, sin suscripciones ni pagos. ¿Nos ayudás a compartirlo? Subí una historia utilizando Focus Time y etiquetanos. @mati.mixer y @knnoknno. Matías Ledesma y Franco Cano.",
};
const titles: typeof defaults = {
  badge: "Etiqueta", catalog: "Descripción en Productos", tagline: "Frase destacada",
  description: "Descripción de la ficha", credits: "Créditos",
  catalogButton: "Botón en Productos", claimButton: "Botón en la ficha", alt: "Texto alternativo del cartel",
};
type Group = "plugin" | "desktop" | "mobile";
type Item = { platform: string; label?: string | null; filename?: string | null; visible?: boolean; group?: Group };
type Page = { copy: Partial<typeof defaults>; items: Item[]; poster: boolean };
const groups: { key: Group; title: string; description: string }[] = [
  { key: "plugin", title: "Plugins para DAW", description: "Instalá Focus Time dentro de tu DAW." },
  { key: "desktop", title: "Aplicación de escritorio", description: "Usá Focus Time sin abrir un DAW." },
  { key: "mobile", title: "Aplicación móvil", description: "Llevá Focus Time con vos." },
];
function defaultGroup(key: string): Group { return key === "ios" || key === "android" ? "mobile" : key === "mac-app" || key === "windows-app" ? "desktop" : "plugin"; }
const input = "block mt-1 w-full rounded-lg border border-white/20 bg-black/40 p-2 text-sm text-white";
function ordered(items: Item[], admin = false) {
  return [...new Set([...Object.keys(targets), ...items.map(i => i.platform)])]
    .filter(key => admin || items.some(i => i.platform === key))
    .map(key => {
      const item = items.find(i => i.platform === key);
      return { key, item, name: item?.label || targets[key] || key };
    });
}
async function posterSrc() {
  return (await apiFetch(api + "/poster")).src || original;
}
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


function Card({ copy, catalog, owned, children }: {
  copy: typeof defaults; catalog: boolean; owned: boolean; children: React.ReactNode;
}) {
  return (
    <article className="grid items-center gap-7 overflow-hidden rounded-3xl border border-[#edc77f]/25 bg-[radial-gradient(ellipse_at_top_left,#423424,#101012_60%)] p-4 text-white md:grid-cols-2 md:p-9">
      <Cover />
      <div className="min-w-0 space-y-4 break-words">
        {copy.badge && <div className="text-xs font-bold uppercase tracking-widest text-[#edc77f]">{copy.badge}</div>}
        {catalog ? <>
          <h2 className="text-4xl font-bold">Focus Time</h2>
          <p className="whitespace-pre-line text-white/85">{copy.catalog}</p>
        </> : <>
          <h1 className="text-5xl font-bold">FOCUS TIME</h1>
          {copy.tagline && <p className="font-bold">{copy.tagline}</p>}
          <p className="whitespace-pre-line text-sm leading-relaxed text-white/85">
            {copy.description}
            {copy.credits && <span className="mt-2 block text-[#edc77f] underline underline-offset-4">{copy.credits}</span>}
          </p>
        </>}
        {children}
      </div>
    </article>
  );
}

function Editor({ page, initial }: { page: Page; initial: Item[] }) {
  const [rows, setRows] = useState(initial);
  const [copy, setCopy] = useState({ ...defaults, ...page.copy });
  const [poster, setPoster] = useState(original);
  const [adding, setAdding] = useState<Group | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    if (page.poster) posterSrc().then(src => { if (live) setPoster(src); })
      .catch(() => { if (live) setError("No se pudo leer el cartel actual."); });
    return () => { live = false; };
  }, [page.poster]);
  async function save(action: () => Promise<string>) {
    setBusy(true); setError(""); setNotice("");
    try { setNotice(await action()); }
    catch (err) { setError(err instanceof Error ? err.message : "No se pudo guardar."); }
    finally { setBusy(false); }
  }
  const refresh = async () => setRows(await apiFetch(api + "/manage"));
  const list = ordered(rows, true);
  const names = list.filter(r => r.item?.visible).map(r => r.name);
  function row(key: string, name: string, item?: Item, group = defaultGroup(key)) {
    return (
      <div key={key + (item?.label || "")} className="my-3 rounded-xl border border-white/15 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="break-all">{targets[key] || name || "Nuevo instalador"}</strong>
          <span className={item?.visible ? "text-emerald-300" : "text-white/60"}>{item ? item.visible ? "Publicado" : "Oculto" : "Sin archivo"}</span>
        </div>
        {item && <p className="my-2 break-all text-xs text-white/70">{item.filename || "ZIP anterior"}</p>}
        <form className="space-y-3" onSubmit={e => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          const file = data.get("zip") as File;
          const label = String(data.get("label") || "").trim();
          if (!label) return setError("Escribí el nombre del botón.");
          if (file?.name && file.size > 32 * 1024 * 1024) return setError("El ZIP supera los 32 MB.");
          if (file?.name && item && !window.confirm("¿Reemplazar el archivo de " + name + " por " + file.name + "?")) return;
          void save(async () => {
            if (file?.name) {
              const result = await apiFetch(api + "/publish/" + key, { method: "POST", body: data });
              form.reset();
              if (key === "new") setAdding(null);
              await refresh();
              return result.visible ? "Instalador actualizado." : "ZIP guardado. Pulsá Publicar cuando esté listo.";
            }
            await apiFetch(api + "/label/" + key, { method: "POST", body: JSON.stringify({ label, category: String(data.get("category") || defaultGroup(key)) }) });
            await refresh();
            return "Nombre y categoría guardados.";
          });
        }}>
          <label className="block text-sm text-white/75">Categoría
            <select className={input} name="category" defaultValue={item?.group || group}>
              {groups.map(group => <option key={group.key} value={group.key}>{group.title}</option>)}
            </select>
          </label>
          <label className="block text-sm text-white/75">Nombre del botón
            <input className={input} name="label" defaultValue={name} maxLength={90} required />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input aria-label={"ZIP para " + (name || "nuevo instalador")} className="min-w-0 max-w-full text-sm" name="zip" type="file" accept=".zip" required={!item} />
            <button className={button}>{item ? "Guardar cambios" : "Subir ZIP"}</button>
            {key === "new" && <button type="button" onClick={() => setAdding(null)}>Cancelar</button>}
          </div>
        </form>
        {item && <div className="mt-3 flex flex-wrap gap-5 text-sm">
          <button type="button" className="font-bold text-[#edc77f]" onClick={() => save(async () => {
            await apiFetch(api + "/visibility/" + key, { method: "POST", body: JSON.stringify({ visible: !item.visible }) });
            await refresh();
            return item.visible ? "Descarga oculta." : "Descarga publicada.";
          })}>{item.visible ? "Ocultar" : "Publicar"}</button>
          <button type="button" className="text-red-300" onClick={() => {
            if (window.confirm("¿Eliminar definitivamente " + name + " y su ZIP? Si querés conservarlo, usá Ocultar."))
              void save(async () => {
                await apiFetch(api + "/publish/" + key, { method: "DELETE" });
                await refresh();
                return "Instalador eliminado.";
              });
          }}>Eliminar ZIP</button>
        </div>}
      </div>
    );
  }
  return (
    <details className="rounded-2xl border border-white/15 p-4 text-white">
      <summary className="cursor-pointer font-semibold text-[#edc77f]">Focus Time · Administrar descargas y página</summary>
      <fieldset disabled={busy} className="mt-4 min-w-0 space-y-4">
        <details open>
          <summary className="cursor-pointer font-semibold">Instaladores · {names.length} publicados</summary>
          <p className="mt-2 text-sm text-white/70">Subí un ZIP de hasta 32 MB por instalador. Los nuevos quedan ocultos hasta que pulses Publicar. Para cambiar la categoría de un archivo existente, elegila y guardá sin volver a subirlo.</p>
          {groups.map(group => (
            <section key={group.key} className="mt-5 border-t border-white/15 pt-4">
              <h3 className="font-semibold text-[#edc77f]">{group.title}</h3>
              <p className="text-sm text-white/70">{group.key === "mobile" ? "iPhone (.ipa) o Android (.apk), cada uno en su ZIP." : group.description}</p>
              {list.filter(r => (r.item?.group || defaultGroup(r.key)) === group.key)
                .map(r => row(r.key, r.name, r.item))}
              {adding === group.key ? row("new", "", undefined, group.key) :
                <button type="button" disabled={adding !== null} className={button} onClick={() => setAdding(group.key)}>+ Agregar instalador</button>}
            </section>
          ))}
        </details>
        <details className="border-t border-white/15 pt-4">
          <summary className="cursor-pointer font-semibold">Textos y vista previa</summary>
          <form className="my-4 space-y-3" onSubmit={e => {
            e.preventDefault();
            void save(async () => {
              await apiFetch(api + "/copy", { method: "POST", body: JSON.stringify(copy) });
              return "Textos publicados.";
            });
          }}>
            {(Object.keys(titles) as (keyof typeof titles)[]).map(k => {
              const long = ["description", "catalog", "alt"].includes(k);
              return <label key={k} className="block text-sm">{titles[k]}
                <textarea rows={long ? 3 : 1} required={["alt", "claimButton", "catalogButton"].includes(k)}
                  className={input} value={copy[k]} maxLength={long ? 1500 : 120}
                  onChange={e => setCopy({ ...copy, [k]: e.target.value })} />
              </label>;
            })}
            <button className={button}>Guardar textos</button>
          </form>
          <p className="mb-2 text-sm text-white/70">Vista previa de Productos y de la ficha</p>
          {[true, false].map(catalog => <Card key={String(catalog)} copy={copy} owned={false} catalog={catalog}>
            <button type="button" disabled className={button}>{catalog ? copy.catalogButton : copy.claimButton}</button>
          </Card>)}
        </details>
        <details className="border-t border-white/15 pt-4">
          <summary className="cursor-pointer font-semibold">Cartel después de descargar</summary>
          <p className="my-3 text-sm text-white/70">Se muestra para todos los instaladores, también en Mis productos. Para cambiar el mensaje de la imagen, subí otro cartel en JPG, PNG o WebP de hasta 3 MB.</p>
          <Image src={poster} width={941} height={1671} alt={copy.alt} unoptimized className="mb-4 h-auto w-44 max-w-full" />
          <form className="flex flex-wrap items-center gap-3" onSubmit={e => {
            e.preventDefault();
            const form = e.currentTarget;
            const data = new FormData(form);
            const file = data.get("image") as File;
            void save(async () => {
              if (file.size > 3 * 1024 * 1024) throw new Error("La imagen supera los 3 MB.");
              const bitmap = await createImageBitmap(file);
              bitmap.close();
              await apiFetch(api + "/poster", { method: "POST", body: data });
              setPoster(await posterSrc()); form.reset();
              return "Cartel actualizado para todas las descargas.";
            });
          }}>
            <input aria-label="Nuevo cartel" type="file" name="image" className="max-w-full text-sm" accept="image/jpeg,image/png,image/webp" required />
            <button className={button}>Cambiar cartel</button>
            {poster !== original && <button type="button" className="underline" onClick={() => {
              if (window.confirm("¿Reemplazar el cartel actual por el original?")) void save(async () => {
                await apiFetch(api + "/poster", { method: "DELETE" });
                setPoster(original);
                return "Cartel original restaurado.";
              });
            }}>Restaurar original</button>}
          </form>
        </details>
      </fieldset>
      {(busy || error || notice) && <p role="status" className={"sticky bottom-2 mt-3 rounded-lg bg-[#19191c] p-3 text-sm " + (error ? "text-red-300" : "text-[#edc77f]")}>{busy ? "Guardando…" : error || notice}</p>}
    </details>
  );
}

export function FocusTime({ view }: { view: "catalog" | "detail" | "account" | "admin" | "preview" }) {
  const { isAuth, loading, user } = useAuth();
  const admin = view === "admin", account = view === "account", catalog = view === "catalog", preview = view === "preview";
  const [page, setPage] = useState<Page | null>(null);
  const [rows, setRows] = useState<Item[]>([]);
  const [owned, setOwned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const thanks = useRef<HTMLDialogElement>(null);
  const [poster, setPoster] = useState(original);
  useEffect(() => {
    if (loading) return;
    let active = true;
    setOwned(false); setError(""); setPage(null);
    Promise.all([
      apiFetch(api + "/page").catch(async (err) => {
        if (admin) throw err;
        const keys: string[] = await apiFetch(api + "/platforms");
        return { copy: {}, poster: false, items: keys.map(platform => ({ platform })) };
      }),
      admin ? apiFetch(api + "/manage") : null,
      isAuth && !catalog && !admin && !preview ? apiFetch(api + "/mine") : null,
    ]).then(([data, list, mine]) => {
      if (!active) return;
      setRows(list || []); setOwned(!!mine?.owned); setPage(data);
    }).catch(() => {
      if (active) setError("No se pudo consultar Focus Time. Volvé a cargar la página.");
    });
    return () => { active = false; };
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
  const warning = error ? (
    <p role="alert" className="text-sm text-red-300">
      {error}
    </p>
  ) : null;

  if (!page) return warning || (catalog || account ? null : <p>Cargando Focus Time…</p>);
  if (admin) return <Editor page={page} initial={rows} />;
  const items = ordered(page.items);
  const copy = { ...defaults, ...page.copy };
  if ((account && !owned) || (catalog && !items.length)) return null;
  if (!items.length && !account && !preview) return <p>Focus Time todavía no está disponible para descargar.</p>;
  async function download(key: string) {
    const image = posterSrc().catch(() => original);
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
    setPoster(await Promise.race([image, new Promise<string>(resolve => window.setTimeout(() => resolve(original), 3000))]));
    thanks.current?.showModal();
  }

  const downloads = (
    <div className="flex flex-col gap-5">
      {groups.map(group => {
        const groupItems = items.filter(item => (item.item?.group || defaultGroup(item.key)) === group.key);
        if (group.key !== "mobile" && !groupItems.length) return null;
        return <section key={group.key} className="space-y-2">
          <div>
            <h2 className="text-base font-bold text-white">{group.title}</h2>
            <p className="text-xs text-white/65">{group.description}</p>
          </div>
          <div className="flex flex-col items-start gap-2">
            {groupItems.map(({ key, name: label }) => (
              <button type="button" className={button + " w-full sm:w-auto"} key={key} disabled={busy} onClick={() => run(() => download(key))}>
                <ArrowDownToLine size={16} />{label}
              </button>
            ))}
            {group.key === "mobile" && ["ios", "android"].filter(key => !items.some(i => i.key === key)).map(key => (
              <span key={key} className="rounded-xl border border-white/15 px-4 py-3 text-sm text-white/60">{targets[key]} · Próximamente</span>
            ))}
          </div>
        </section>;
      })}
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
          src={poster}
          width={941}
          height={1671}
          unoptimized
          className="block h-auto max-h-[94dvh] w-auto max-w-[96vw] object-contain"
          alt={poster === original ? defaults.alt : copy.alt}
          onError={() => setPoster(original)}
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
      {!items.length && (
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
    <Card copy={copy} catalog={catalog} owned={owned}>
        {catalog ? (
          <Link className={button} href={path}>
            {copy.catalogButton}
          </Link>
        ) : owned ? (
          downloads
        ) : preview ? (
          <button type="button" disabled className={button}>
            {copy.claimButton}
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
            {busy ? "Guardando…" : copy.claimButton}
          </button>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-4">
              <Link className={button} href={"/login?redirect=" + path}>
                {copy.claimButton}
              </Link>
              <Link className="underline" href={"/register?redirect=" + path}>
                Crear cuenta gratis
              </Link>
            </div>
          </>
        )}
        {warning}
    </Card>
  );
}
