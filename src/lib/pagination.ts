/**
 * Safe offset/limit pagination helper for Supabase / API list queries.
 */
export interface PageParams {
  page?: number;
  pageSize?: number;
}

export function normalizePageParams(
  params: PageParams = {},
  options: { defaultSize?: number; maxSize?: number } = {},
) {
  const defaultSize = options.defaultSize ?? 25;
  const maxSize = options.maxSize ?? 100;
  const page = Math.max(1, Math.floor(params.page ?? 1));
  const pageSize = Math.max(1, Math.min(maxSize, Math.floor(params.pageSize ?? defaultSize)));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, from, to };
}
