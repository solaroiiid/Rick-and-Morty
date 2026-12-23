const CATEGORIES = [
  "characters",
  "episodes",
  "seasons",
  "dimensions",
  "locations",
  "organizations",
  "species",
  "technology",
  "comics",
];

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: HEADERS,
  });
}

function normalize(value) {
  return String(value || "").toLowerCase();
}

export function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: HEADERS,
  });
}

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);

    const query = (
      url.searchParams.get("q") || ""
    ).trim().toLowerCase();

    const category = (
      url.searchParams.get("category") || ""
    ).trim().toLowerCase();

    const limit = Number(
      url.searchParams.get("limit") || 20
    );

    if (!query || query.length > 200) {
      return json({
        success: false,
        error: "Query must contain 1-200 characters.",
        example: "/api/wiki/search?q=portal",
      }, 400);
    }

    if (category && !CATEGORIES.includes(category)) {
      return json({
        success: false,
        error: "Invalid category.",
        available_categories: CATEGORIES,
      }, 400);
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return json({
        success: false,
        error: "Limit must be an integer between 1 and 100.",
      }, 400);
    }

    const response = await context.env.ASSETS.fetch(
      new Request(
        new URL("/api-data/search.json", url.origin)
      )
    );

    if (!response.ok) {
      return json({
        success: false,
        error: "Search index is unavailable.",
      }, 503);
    }

    const articles = await response.json();
    const terms = query.split(/\s+/);

    const results = articles
      .filter(article =>
        !category || article.category === category
      )
      .map(article => {
        const title = normalize(article.title);
        const description = normalize(article.description);
        const tags = normalize(
          (article.tags || []).join(" ")
        );
        const content = normalize(article.content);

        let score = 0;

        for (const term of terms) {
          if (title.includes(term)) score += 10;
          if (description.includes(term)) score += 5;
          if (tags.includes(term)) score += 4;
          if (content.includes(term)) score += 1;
        }

        if (title === query) score += 20;

        const { content: body, ...metadata } = article;

        return {
          ...metadata,
          score,
        };
      })
      .filter(article => article.score > 0)
      .sort((a, b) =>
        b.score - a.score ||
        a.title.localeCompare(b.title)
      );

    return json({
      success: true,
      wiki: "Rick and Morty Wiki",
      query,
      category: category || "all",
      total: results.length,
      count: Math.min(results.length, limit),
      results: results.slice(0, limit),
    });

  } catch (error) {
    return json({
      success: false,
      error: "Unable to search the wiki.",
    }, 500);
  }
}
