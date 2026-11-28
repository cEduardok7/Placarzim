// Função do Netlify: busca os jogos do Brasileirão na football-data.org
// e devolve uma lista enxuta para o site. A chave fica guardada no Netlify
// (variável de ambiente FOOTBALL_DATA_KEY) e nunca aparece no navegador.

export default async () => {
  const key = Netlify.env.get("FOOTBALL_DATA_KEY");
  const season = Netlify.env.get("TEMPORADA") || "2026";
  const json = (obj, status = 200, cache = true) =>
    new Response(JSON.stringify(obj), {
      status,
      headers: {
        "content-type": "application/json; charset=utf-8",
        // o navegador guarda por 1 minuto; a CDN do Netlify por 1 minuto,
        // servindo a versão anterior por até 5 min enquanto atualiza.
        // Assim o limite grátis da API (10 consultas por minuto) nunca estoura.
        "cache-control": cache ? "public, max-age=60" : "no-store",
        "netlify-cdn-cache-control": cache
          ? "public, durable, s-maxage=60, stale-while-revalidate=300"
          : "no-store",
      },
    });

  if (!key) return json({ erro: "Falta a variável FOOTBALL_DATA_KEY no Netlify" }, 500, false);

  try {
    const r = await fetch(
      `https://api.football-data.org/v4/competitions/BSA/matches?season=${season}`,
      { headers: { "X-Auth-Token": key } }
    );
    if (!r.ok) return json({ erro: `football-data.org respondeu ${r.status}` }, 502, false);
    const d = await r.json();
    const matches = (d.matches || []).map((m) => ({
      r: m.matchday,
      st: m.status,
      utc: m.utcDate,
      h: m.homeTeam?.name,
      hn: `${m.homeTeam?.shortName || ""} ${m.homeTeam?.tla || ""}`,
      a: m.awayTeam?.name,
      an: `${m.awayTeam?.shortName || ""} ${m.awayTeam?.tla || ""}`,
      sh: m.score?.fullTime?.home ?? null,
      sa: m.score?.fullTime?.away ?? null,
    }));
    return json({ at: new Date().toISOString(), season: +season, matches });
  } catch (e) {
    return json({ erro: String(e) }, 502, false);
  }
};

export const config = { path: "/api/jogos" };
