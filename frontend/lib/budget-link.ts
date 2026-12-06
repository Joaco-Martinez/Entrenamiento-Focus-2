export function matiBudgetPath(currency: "ARS" | "USD") {
  return "/Mati.mixer-Presupuesto(" + currency + ")";
}

export function isMatiBudgetPath(path: string | null) {
  return path === "/Mati.mixer-Presupuesto" || path === matiBudgetPath("ARS") || path === matiBudgetPath("USD");
}

export function budgetSharePath(token: string, alias?: string | null, currency: "ARS" | "USD" = "ARS"): string {
  if (alias === "knno") return "/knno-presupuesto";
  if (alias === "presupuestomati.mixer") return matiBudgetPath(currency);
  if (!/^[0-9a-f]{48}$/.test(token)) return "/presupuesto/" + encodeURIComponent(token);

  const bytes = token.match(/../g)!.map(pair => parseInt(pair, 16));
  const code = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return "/p/" + code;
}
