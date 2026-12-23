import {
  McpServer,
  WebStandardStreamableHTTPServerTransport
} from "@modelcontextprotocol/server";

import { z } from "zod";

import * as list from "./functions/API/wiki/list.js";
import * as page from "./functions/API/wiki/page.js";
import * as search from "./functions/API/wiki/search.js";

const categories = z.enum([
  "characters",
  "episodes",
  "seasons",
  "dimensions",
  "locations",
  "organizations",
  "species",
  "technology",
  "comics"
]);

export async function handleMcp(request, env, ctx) {
  const server = new McpServer({
    name: "rick-and-morty-wiki",
    version: "1.0.0"
  });

  async function callApi(handler, path, params = {}) {
    const url = new URL(path, request.url);

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    try {
      const response = await handler.onRequestGet({
        request: new Request(url),
        env,
        waitUntil: ctx.waitUntil.bind(ctx)
      });

      const data = await response.json();

      return {
        isError: !response.ok || data.success === false,
        content: [
          {
            type: "text",
            text: JSON.stringify(data, null, 2)
          }
        ]
      };
    } catch {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: "Unable to retrieve wiki data."
          }
        ]
      };
    }
  }

  server.registerTool(
    "search_wiki",
    {
      title: "Search the wiki",
      description:
        "Search Rick and Morty wiki articles by keywords and category.",
      inputSchema: z.object({
        query: z.string().min(1).max(200),
        category: categories.optional(),
        limit: z.number().int().min(1).max(100).default(10)
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      }
    },
    async ({ query, category, limit }) =>
      callApi(search, "/api/wiki/search", {
        q: query,
        category,
        limit
      })
  );

  server.registerTool(
    "get_article",
    {
      title: "Read a wiki article",
      description:
        "Retrieve a complete wiki article using its slug, such as characters/rick-sanchez.",
      inputSchema: z.object({
        slug: z.string().min(1).max(300)
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      }
    },
    async ({ slug }) =>
      callApi(page, "/api/wiki/page", { slug })
  );

  server.registerTool(
    "list_articles",
    {
      title: "Browse wiki articles",
      description:
        "List available Rick and Morty wiki articles, optionally filtered by category.",
      inputSchema: z.object({
        category: categories.optional()
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      }
    },
    async ({ category }) =>
      callApi(list, "/api/wiki/list", { category })
  );

  const transport =
    new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true
    });

  await server.connect(transport);

  return transport.handleRequest(request);
}
