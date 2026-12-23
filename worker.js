import * as list from "./functions/API/wiki/list.js";
import * as page from "./functions/API/wiki/page.js";
import * as search from "./functions/API/wiki/search.js";
import { handleMcp } from "./mcp.js";

const routes = {
  "/api/wiki/list": list,
  "/api/wiki/page": page,
  "/api/wiki/search": search,
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");

    // ChatGPT MCP endpoint
    if (path === "/mcp") {
      return handleMcp(request, env, ctx);
    }

    // Existing wiki API
    const handler = routes[path];

    if (handler) {
      const context = {
        request,
        env,
        waitUntil: ctx.waitUntil.bind(ctx),
      };

      if (request.method === "OPTIONS") {
        return handler.onRequestOptions(context);
      }

      if (request.method === "GET") {
        return handler.onRequestGet(context);
      }

      return Response.json(
        {
          success: false,
          error: "Method not allowed.",
        },
        {
          status: 405,
          headers: {
            "Allow": "GET, OPTIONS",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    if (path.startsWith("/api/")) {
      return Response.json(
        {
          success: false,
          error: "Endpoint not found.",
        },
        { status: 404 }
      );
    }

    // Existing MkDocs website
    return env.ASSETS.fetch(request);
  },
};
