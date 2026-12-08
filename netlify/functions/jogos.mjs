// Função do Netlify: busca os jogos do Brasileirão na football-data.org
// e devolve uma lista enxuta para o site. A chave fica guardada no Netlify
// (variável de ambiente FOOTBALL_DATA_KEY) e nunca aparece no navegador.

export default async (req) => {
  const key = Netlify.env.get("FOOTBALL_DATA_KEY");
  // temporada pedida pelo site (?temporada=2027); sem ela, usa a variável TEMPORADA ou o ano atual
  const pedida = new URL(req.url).searchParams.get("temporada");
  const season = /^20\d\d$/.test(pedida || "") ? pedida : (Netlify.env.get("TEMPORADA") || String(new Date().getUTCFullYear()));
  const antiga = +season < new Date().getUTCFullYear() - 1;
  const json = (obj, status = 200, cache = true) =>
    new Response(JSON.stringify(obj), {
      status,
      headers: {
        "content-type": "application/json; charset=utf-8",
        // o navegador sempre pergunta de novo (F5 traz o placar mais recente);
        // a CDN do Netlify guarda por 30 segundos, então a API é consultada
        // no máximo 2 vezes por minuto e o limite grátis (10/min) não estoura.
        "cache-control": cache ? "public, max-age=0, must-revalidate" : "no-store",
        // CDN guarda só 30 segundos e nunca entrega cópia velha
        // temporadas antigas não mudam: a CDN guarda por 1 dia
        "netlify-cdn-cache-control": cache ? (antiga ? "public, s-maxage=86400" : "public, s-maxage=30") : "no-store",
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
