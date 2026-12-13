import { FocusTime } from "@/components/FocusTime";
export const metadata = {
  title: "Focus Time | Entrenamiento Focus",
  description:
    "Medí tus horas, calculá tu promedio y organizá tus pausas. Plugin gratuito para tu DAW.",
};
export default function Page() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-24">
      <FocusTime view="detail" />
    </main>
  );
}
