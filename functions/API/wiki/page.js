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

    const slug = (
      url.searchParams.get("slug") || ""
    ).trim();

    if (!slug) {
      return json({
        success: false,
        error: "Missing slug parameter.",
        example: "characters/rick-sanchez",
      }, 400);
    }

    const validSlug =
      /^[a-z0-9_-]+(?:\/[a-z0-9_-]+)+$/;

    if (!validSlug.test(slug)) {
      return json({
        success: false,
        error: "Invalid article slug.",
      }, 400);
    }

    const dataPath = `/api-data/pages/${slug}.json`;

    const response = await context.env.ASSETS.fetch(
      new Request(new URL(dataPath, url.origin))
    );

    if (response.status === 404) {
      return json({
        success: false,
        error: "Article not found.",
        slug: slug,
      }, 404);
    }

    if (!response.ok) {
      return json({
        success: false,
        error: "Article data is unavailable.",
      }, 503);
    }

    const article = await response.json();

    return json({
      success: true,
      wiki: "Rick and Morty Wiki",
      article: article,
    });

  } catch (error) {
    return json({
      success: false,
      error: "Unable to retrieve the article.",
    }, 500);
  }
}
