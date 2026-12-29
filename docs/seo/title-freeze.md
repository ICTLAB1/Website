# Title and heading freeze: 29 December 2026 to 26 January 2027

Five pages lost Google clicks between 1–14 December and 15–28 December 2026. Their titles and H1s were changed several
times between 10 and 21 December, so a further change would make the effect of the body-copy work (questions from real
searches, a clear opening answer, internal links, a review date) impossible to read. **No title or H1 on these pages is
to change for four weeks, until 26 January 2027.**

| Page | Title comes from | H1 comes from |
| --- | --- | --- |
| `/blog/autocad-subscription-price-in-india` | `blog-snippets.ts` (`titles`, price from the catalogue) | `2026-12-page-one-push.ts` (`POST_HEADINGS`) |
| `/products/microsoft-office-ltsc-standard-2024` | `products/[slug]/page.tsx` (`PRICE_TITLE_PHRASES`) | the product name |
| `/products/microsoft-office-ltsc-professional-plus-2024` | `products/[slug]/page.tsx` (`PRICE_TITLE_PHRASES`) | `content/seo/product-microsoft-office-ltsc-professional-plus-2024.json` and `easy-search-seo.ts` |
| `/products/windows-11-pro-upgrade` | `easy-search-seo.ts` (`title`, which wins) and `content/seo/product-windows-11-pro-upgrade.json` (`seoTitle`) | the JSON file (`h1`) |
| `/price-list` | `price-list/page.tsx` and `short-titles.ts` | `price-list/page.tsx` |

The one change made when the freeze began: the Windows 11 Pro upgrade title went back to the 10 December wording,
"Windows 11 Pro Licence Price in India".

`tests/title-freeze.test.ts` fails if one of these values changes before 26 January 2027. After that date it stops
checking. To change a title on purpose inside the window, change the value and the test together and say why in the pull
request.

What changed instead (body only): the opening answer now shows the catalogue price where the page has one, new
questions use the words people searched for, the pages are linked from the home page and from related guides, and each
page says when it was last reviewed.
