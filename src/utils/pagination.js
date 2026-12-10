// Turns ?page=&limit= into skip/limit values, and builds the meta block
// returned with paginated lists.
function getPagination(query, { defaultLimit = 10, maxLimit = 50 } = {}) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
}

function buildMeta({ page, limit }, total) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) || 1 };
}

module.exports = { getPagination, buildMeta };
