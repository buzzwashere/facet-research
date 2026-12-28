# facet-research

Prototypes of seven faceted search layouts, built with Vue 3, Pinia, Vue Router,
and Vuetify 4. All seven search the same sample news reports.

```
npm install
npm run dev      # http://localhost:9006
```

| Page | Layout |
|---|---|
| `/sidebar` | Filters in a left column, applied immediately. Becomes a tray on small screens. |
| `/toolbar` | Filters in dropdowns above the results, applied immediately. |
| `/tray` | Filters in a slide-in panel, applied together. |
| `/search-box` | Filters suggested while you type, with the tray as a backup. |
| `/category` | Pick a report type, then see the filters made for it. |
| `/query-builder` | Conditions combined with all, any, and none. Queries can be saved. |
| `/guided` | Four or five plain questions that set the filters. |

The reasons behind each layout, with sources, are in [docs/research.md](docs/research.md).

On desktop, every page fits the window: results and filters scroll inside their own
panels, using the `fit` classes in `src/App.vue`. Phones scroll the page as usual.

Results show as cards or as a compact list, and the header has a light and dark
theme switch. These choices and the items per page (20 at first) are remembered in the browser, in
`src/stores/preferences.ts`. The theme starts out matching the system setting.

## Accessibility

The target is WCAG 2.1 AA, which covers the Section 508 rules for web pages.

- **Color:** text has a contrast of at least 4.5 to 1, and icons and control borders at least
  3 to 1. The colors are in `src/plugins/vuetify.ts`, so check both themes after changing one.
- **Focus:** the outline is set once, in `src/App.vue`. When a control disappears after it is
  used, call `focusIfLost` from `src/composables/focus.ts`, so keyboard users keep their place.
- **Announcements:** result counts, new pages, and errors are read out by screen readers.

## Things to type in the search box

| Text | What it offers |
|---|---|
| `lond` | Location: London, and within 250 km of London |
| `politics in london` | Both filters at once |
| `high priority` | Priority: High |
| `storm near new york` | The keyword and a distance |
| `51.5, -0.12` | Distances from that point |
| `ellingsworth` | A person, by any part of the name |

Words that are not filters stay in the box as a text search. Enter searches for
the text as typed, and Backspace in an empty box removes the last filter.

## Sample data

`public/data/reports.json` holds 247 reports. The cities are real, and the people,
sources, and events are invented. Each report has a type, title, abstract,
keywords, priority, people, source, publication time, and location. It also has one
or two details that depend on its type, such as a sport or a weather hazard. Reports from
remote places have coordinates and no place name.

"Last 24 hours" and similar filters count back from the newest report, because the
sample data does not age.

## How data flows

```
view -> stores/reportSearch.ts -> api/reports.ts -> api/client.ts -> api/mock/server.ts -> public/data/reports.json
```

- `src/stores/reportSearch.ts` is the Pinia store that six of the layouts share. It
  holds the search, the results, and the loading and error state.
- `src/stores/queryBuilder.ts` serves the query builder, because nested rules do not
  fit flat filters. Both stores get their results logic from `src/stores/results.ts`.
- `src/api/reports.ts` has the endpoints:
  - `GET /api/reports?type=Politics&location=London&page=2`
  - `GET /api/reports/suggest?q=politics+lond`
  - `GET /api/reports/fields`, what the query builder can ask about
  - `POST /api/reports/query`, with the rules as JSON
  - `GET` and `POST /api/saved-searches`, `PUT` and `DELETE /api/saved-searches/:id`
- `src/api/mock/` plays the backend, with a short delay. `searchEngine.ts` filters,
  counts, sorts, and pages. `suggestEngine.ts` turns typed text into filters.
  `queryEngine.ts` runs query builder rules. `savedSearches.ts` keeps saved searches
  in this browser's localStorage.

To use a real backend, set `VITE_API_BASE_URL` in `.env.local`. The server must
return the `SearchResponse` and `SuggestResponse` shapes in `src/api/types.ts`,
and the query builder shapes in `src/api/rules.ts`.

## Other commands

```
npm test                 # search, suggestion, and query tests
npm run build            # type check and production build
npm run generate-data    # rebuild public/data/reports.json
```

To add a facet, add it to `FACETS` in `src/api/mock/searchEngine.ts` and to
`FACET_KEYS` in `src/api/searchParams.ts`. The layouts and the search box pick it up. A
facet for one report type goes in `CATEGORY_FACETS` in `src/api/categories.ts` instead.

The first version, which searched laptops, is in `archive/laptop-version.zip`.
