import { handleAnnouncementRoute } from "./routes/announcement.js";
import { handleOgRoute } from "./routes/og.js";
import {
  handleDefaultProxy,
  handleSeProxy,
  handleBonusMinerProxy,
  handleReferralProxy,
  handleMexcProxy,
} from "./routes/proxy.js";
import { fetchAndStoreDailyPrices, handlePricesRoute } from "./routes/prices.js";
import { handleRateLimitRoutes } from "./routes/rate-limit.js";
import { handleShareRoutes } from "./routes/share.js";
import { handleStatsRoute } from "./routes/stats.js";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_EXPORTS_PER_DAY = 3;
const MAX_SHARES_PER_DAY = 3;

const ALLOWED_ORIGINS = new Set([
  "https://rewardtrackr.com",
  "https://josegouveia9.github.io",
  "http://localhost:5173",
  "http://localhost:4173",
]);

/** Echoes the Origin only if allow-listed, otherwise falls back to the production origin. */
function corsHeaders(request) {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : "https://rewardtrackr.com";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export default {
  async fetch(request, environment) {
    const url = new URL(request.url);
    const CORS_HEADERS = corsHeaders(request);
    const jsonResponse = (body, status = 200) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const ogResponse = await handleOgRoute({ url, request });
    if (ogResponse) return ogResponse;

    const announcementResponse = await handleAnnouncementRoute({
      url,
      request,
      environment,
      jsonResponse,
    });
    if (announcementResponse) return announcementResponse;

    const statsResponse = await handleStatsRoute({ url, request, jsonResponse, environment });
    if (statsResponse) return statsResponse;

    const pricesResponse = await handlePricesRoute({ url, jsonResponse, environment });
    if (pricesResponse) return pricesResponse;

    const rateLimitResponse = await handleRateLimitRoutes({
      url,
      request,
      environment,
      jsonResponse,
      maxExportsPerDay: MAX_EXPORTS_PER_DAY,
    });
    if (rateLimitResponse) return rateLimitResponse;

    const shareResponse = await handleShareRoutes({
      url,
      request,
      environment,
      jsonResponse,
      maxBytes: MAX_BYTES,
      maxSharesPerDay: MAX_SHARES_PER_DAY,
    });
    if (shareResponse) return shareResponse;

    const seProxyResponse = await handleSeProxy({
      url,
      request,
      corsHeaders: CORS_HEADERS,
    });
    if (seProxyResponse) return seProxyResponse;

    const bonusMinerProxyResponse = await handleBonusMinerProxy({
      url,
      request,
      corsHeaders: CORS_HEADERS,
    });
    if (bonusMinerProxyResponse) return bonusMinerProxyResponse;

    const referralProxyResponse = await handleReferralProxy({
      url,
      request,
      corsHeaders: CORS_HEADERS,
    });
    if (referralProxyResponse) return referralProxyResponse;

    const mexcProxyResponse = await handleMexcProxy({
      url,
      corsHeaders: CORS_HEADERS,
    });
    if (mexcProxyResponse) return mexcProxyResponse;

    return handleDefaultProxy({
      url,
      request,
      corsHeaders: CORS_HEADERS,
    });
  },

  async scheduled(event, environment, executionContext) {
    executionContext.waitUntil(
      fetchAndStoreDailyPrices(environment).catch((error) => {
        console.error("[scheduled] failed to fetch/store daily prices:", error);
      }),
    );
  },
};
