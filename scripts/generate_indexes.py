import json
import re
from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
OUTPUT = DOCS / "api-data"

CATEGORIES = [
    "characters",
    "episodes",
    "seasons",
    "dimensions",
    "locations",
    "organizations",
    "species",
    "technology",
    "comics",
]


def parse_markdown(path):
    content = path.read_text(encoding="utf-8")
    metadata = {}
    body = content

    match = re.match(
        r"\A---\s*\n(.*?)\n---\s*(?:\n|$)",
        content,
        re.DOTALL,
    )

    if match:
        metadata = yaml.safe_load(match.group(1)) or {}
        body = content[match.end():]

    heading = re.search(
        r"^#\s+(.+)$",
        body,
        re.MULTILINE,
    )

    title = metadata.get("title") or (
        heading.group(1).strip()
        if heading
        else path.stem.replace("-", " ").title()
    )

    relative = path.relative_to(DOCS)
    slug = relative.with_suffix("").as_posix()

    return {
        "id": slug,
        "slug": slug,
        "title": title,
        "category": relative.parts[0],
        "description": metadata.get("description", ""),
        "tags": metadata.get("tags", []),
        "url": f"/{slug}/",
        "content": body.strip(),
    }


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)

    path.write_text(
        json.dumps(
            data,
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )


def generate_indexes():
    articles = []

    for category in CATEGORIES:
        directory = DOCS / category

        if not directory.exists():
            continue

        for path in sorted(directory.rglob("*.md")):
            if path.name == "index.md":
                continue

            article = parse_markdown(path)
            articles.append(article)

            write_json(
                OUTPUT / "pages" / f"{article['slug']}.json",
                article,
            )

    articles.sort(
        key=lambda article: article["title"].casefold()
    )

    summaries = [
        {
            key: value
            for key, value in article.items()
            if key != "content"
        }
        for article in articles
    ]

    write_json(OUTPUT / "index.json", summaries)
    write_json(OUTPUT / "search.json", articles)

    for category in CATEGORIES:
        category_articles = [
            article
            for article in summaries
            if article["category"] == category
        ]

        write_json(
            OUTPUT / "categories" / f"{category}.json",
            category_articles,
        )

    print(f"Indexed {len(articles)} wiki articles.")


if __name__ == "__main__":
    generate_indexes()
