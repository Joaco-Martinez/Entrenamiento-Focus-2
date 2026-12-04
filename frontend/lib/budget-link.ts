export function budgetSharePath(token: string, alias?: string | null): string {
  if (alias === "knno") return "/knno-presupuesto";
  if (alias === "presupuestomati.mixer") return "/Mati.mixer-Presupuesto";
  if (!/^[0-9a-f]{48}$/.test(token)) return "/presupuesto/" + encodeURIComponent(token);

  const bytes = token.match(/../g)!.map(pair => parseInt(pair, 16));
  const code = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return "/p/" + code;
}
