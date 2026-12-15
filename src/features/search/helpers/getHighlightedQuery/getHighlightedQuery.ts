/* eslint-disable local-rules/queries-must-be-in-queries-folder */
export function getHighlightedQuery(query: string, partToHighlight: string): string {
  if (partToHighlight === '') return query

  const escapedPartToHighlight = partToHighlight.replaceAll(/[\\^$*+?.()|[\]{}]/g, String.raw`\$&`)

  // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp -- regex metacharacters escaped above
  const regex = new RegExp(escapedPartToHighlight, 'gi')

  return query.replaceAll(regex, '<mark>$&</mark>')
}
