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

export function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: HEADERS,
  });
}

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);

    const category = (
      url.searchParams.get("category") || ""
    ).trim().toLowerCase();

    if (category && !CATEGORIES.includes(category)) {
      return json({
        success: false,
        error: "Invalid category.",
        available_categories: CATEGORIES,
      }, 400);
    }

    const dataPath = category
      ? `/api-data/categories/${category}.json`
      : "/api-data/index.json";

    const response = await context.env.ASSETS.fetch(
      new Request(new URL(dataPath, url.origin))
    );

    if (!response.ok) {
      return json({
        success: false,
        error: "Wiki index is unavailable.",
      }, 503);
    }

    const articles = await response.json();

    return json({
      success: true,
      wiki: "Rick and Morty Wiki",
      category: category || "all",
      count: articles.length,
      categories: CATEGORIES,
      articles: articles,
    });

  } catch (error) {
    return json({
      success: false,
      error: "Unable to retrieve wiki articles.",
    }, 500);
  }
}
