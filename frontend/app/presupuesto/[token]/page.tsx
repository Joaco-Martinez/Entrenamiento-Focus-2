import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BudgetPresentation } from "@/components/BudgetPresentation";
import { type BudgetContent, type BudgetProducer } from "@/services/budgets.service";

// Los presupuestos son privados por enlace: renderizado SSR sin almacenamiento
// intermedio y sin exponer los datos del cliente en componentes interactivos.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  if ((await params).token !== "knno") return {};
  const title = "PROD BY KNNO | Presupuesto de Franco Cano";
  const description = "Servicios de producción musical, mezcla y mastering de Franco Cano. Paquetes, precios y formas de pago.";
  const image = "https://www.entrenamientofocus.com.ar/prod-by-knno.jpg";
  return {
    title, description,
    openGraph: {
      type: "website", locale: "es_AR", siteName: "PROD BY KNNO", title, description,
      url: "https://www.entrenamientofocus.com.ar/knno-presupuesto",
      images: [{ url: image, width: 1200, height: 630, type: "image/jpeg", alt: "PROD BY KNNO" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

type SharedBudget = {
  title: string;
  clientName: string;
  producer?: BudgetProducer;
  content: BudgetContent;
};

export default async function SharedBudgetPage({
  params, searchParams,
}: {
  searchParams: Promise<{ moneda?: string | string[] }>;
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  // Los enlaces se generan con crypto.randomBytes(24).toString("hex").
  if (token !== "knno" && token !== "presupuestomati.mixer" && !/^[a-f\d]{48}$/i.test(token)) notFound();

  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (!apiUrl) throw new Error("La dirección de la API no está configurada");

  const response = await fetch(`${apiUrl}/budgets/share/${encodeURIComponent(token)}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("No se pudo obtener el presupuesto");

  const payload: { budget?: SharedBudget } = await response.json();
  if (!payload.budget || !payload.budget.content) notFound();

  const fixedMati = token === "presupuestomati.mixer";
  const usd = fixedMati && (await searchParams).moneda === "USD";
  const content = payload.budget.content;


  return (
    <BudgetPresentation
      title={payload.budget.title}
      clientName={payload.budget.clientName}
      producer={payload.budget.producer === "mati" ? "mati" : "fran"}
      data={content}
      displayUsd={usd}
      currencySwitch={fixedMati}
    />
  );
}
