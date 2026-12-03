/** Keep the package contributor team typed as an organisation in Docusaurus blog schema. */
export function withTeamOrganisation(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withTeamOrganisation);
  if (value === null || typeof value !== 'object') return value;

  const record: Record<string, unknown> = Object.fromEntries(
    Object.entries(value).map(([key, nested]) => [key, withTeamOrganisation(nested)]),
  );
  if (record['@type'] === 'Person' && record.name === 'Strata Storage team') {
    record['@type'] = 'Organization';
  }
  return record;
}
