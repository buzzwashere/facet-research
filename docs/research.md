# Faceted search layouts: research notes

Gathered December 2026. Most of the published testing is about online stores, so
treat it as a guide rather than proof for other kinds of site.

## The first three layouts

| | Sidebar | Toolbar | Filter tray |
|---|---|---|---|
| Where filters are | Left column, always visible | Dropdowns above the results | Panel opened by one button |
| When they apply | After each choice | After each choice | All at once, with a button |
| Best for | Many filter types on desktop | A few filter types, visual results | Phones, or people with several criteria in mind |
| Main cost | Uses page width | Values hidden until a menu opens | Filters out of sight |

**Recommendation:** start with the sidebar on desktop and the tray on phones. The
sidebar prototype does this already. Use the toolbar only when there are few
filter types. For news reports, add the search box on top (see below).

## The search box with filter suggestions

Typing offers filters that match the words, with the number of results each would
give. This suits news reports because people, places, and keywords are long lists
that are slow to scan as checkboxes. The cost is that people must guess what they
can type, so the prototype shows examples when the box is clicked and keeps the
filter tray one press away.

- **Keep the list short.** Baymard saw too many suggestions cause choice paralysis,
  without giving a number. The prototype shows at most 8, and 3 per facet. [6]
- **Keyboard and screen readers.** The box follows the W3C combobox pattern. Focus
  stays in the input, and nothing is highlighted until an arrow key is pressed. [7]

I found no published testing of this exact pattern, where suggestions become
filters. The phrase reading ("politics london" as two filters) is a design choice
to try out, not a finding.

## Category first, then filters

People pick a type of news, and then see filters that only make sense for it, such
as Sport for Sports or Hazard for Weather. This is worth it only if the real
reports carry details like these. I invented the ones in the sample data.

- **Filters made for the category.** Baymard recommends them for each product type,
  and reports that 42% of large online stores lack them for several main
  categories. [8]
- **The extra step can hurt.** On sites with small catalogs, Baymard found that
  category pages in between got in the way: 31% of participants struggled to reach
  the product list. The prototype keeps a "See all reports" link for this. [9]

## Query builder with saved searches

People combine conditions with all, any, and none, then save the query. This is the
only layout that can say "Weather, or anything about a hospital", or leave things
out.

- **Limit the nesting.** The makers of DataTables limit how deep groups can go, to
  avoid endless nesting. The prototype allows one level of groups. [10]
- **Show the logic.** VMware's redesign shows nesting visually and switches between
  AND and OR with a direct toggle instead of a dropdown. The prototype does the
  same, in the words "all" and "any". [11]

These are product decisions by two vendors, not studies. I found no published
testing of query builders or saved searches.

## Guided questions

A few plain questions set the filters, one at a time. The person can skip any
question, or go to the results at any point.

- **Few questions, and only relevant ones.** Vendor guides suggest anywhere from 4
  to 12 questions, hiding those that do not apply, and showing progress. The
  prototype asks 4, plus 1 that depends on the type of news. [12] [13]

This is advice from companies that sell quiz tools. I found nothing on it from
Baymard or Nielsen Norman Group.

## What the sources say about the first three

- **Sidebar or toolbar.** Baymard found that a horizontal toolbar can beat the
  sidebar on some sites, but its later update advises caution and suggests
  considering a sidebar instead. It describes trouble above roughly 6 to 8 filter
  types. [1]
- **Tray on phones.** Nielsen Norman Group describes a tray over the results as
  better than a separate filter screen, because people can still see the results.
  It points to a right-hand panel, with the left edge of the results showing, and
  a result total that is always visible. [2]
- **When to apply.** Immediate updates suit people who are exploring. Batch
  updates suit people who already have several criteria. Nielsen Norman Group
  leans toward an Apply button, and recommends one on mobile. [3]
- **Phones need their own layer.** Baymard recommends an overlay or bottom sheet
  with a "Show X results" button instead of a squeezed sidebar. [4]
- **Counts.** Within a facet where choices are ORed, each count should ignore
  that facet's own selection. Otherwise picking one brand makes every other brand
  show 0. [5]

Sources 2 and 3 were read directly, up to about the first 7,000 characters of
each. Sources 1 and 4 to 13 were read as search summaries only.

1. https://baymard.com/research-articles/horizontal-filtering-sorting-design
2. https://www.nngroup.com/articles/mobile-faceted-search/ (2015)
3. https://www.nngroup.com/articles/applying-filters/ (2016)
4. https://baymard.com/learn/ecommerce-filter-ui
5. https://www.meilisearch.com/docs/capabilities/filtering_sorting_faceting/advanced/disjunctive_facets
6. https://baymard.com/research-articles/autocomplete-design
7. https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/
8. https://baymard.com/blog/ecommerce-filter-ui
9. https://baymard.com/research-articles/dtc-avoid-intermediary-category-pages
10. https://datatables.net/forums/discussion/comment/201605
11. https://blogs.vmware.com/euc/2022/06/see-the-new-query-builder-user-interface-in-workspace-one-intelligence.html
12. https://bluebarry.ai/shopify-quiz-faq/how-many-questions-should-a-shopify-quiz-have
13. https://typeform.com/blog/craft-product-recommendation-quiz

## Behavior shared by the prototypes

The query builder is the exception to most of these: its rules replace the chips,
and they are kept in saved searches instead of the URL.

- Values in one facet are ORed, and facets are ANDed together. People and
  Keywords are the exception: choosing two finds reports that have both.
- Values that would give no results are disabled, not hidden, so lists do not jump.
- Applied filters show as removable chips above the results.
- The search is in the URL, so it can be bookmarked and Back undoes a filter.
