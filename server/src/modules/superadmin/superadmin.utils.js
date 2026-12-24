export function httpError(status, message, errors = null) {
  const err = new Error(message);
  err.status = status;
  if (errors) err.errors = errors;
  return err;
}

export function parsePagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function parseDateRange(from, to, fieldLabel = "date") {
  const range = {};
  if (from) {
    const start = new Date(from);
    if (Number.isNaN(start.getTime())) {
      throw httpError(400, `Invalid 'from' ${fieldLabel}.`);
    }
    range.gte = start;
  }
  if (to) {
    const end = new Date(to);
    if (Number.isNaN(end.getTime())) {
      throw httpError(400, `Invalid 'to' ${fieldLabel}.`);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(to))) {
      end.setUTCHours(23, 59, 59, 999);
    }
    range.lte = end;
  }
  if (range.gte && range.lte && range.gte > range.lte) {
    throw httpError(400, `'from' ${fieldLabel} cannot be after 'to' ${fieldLabel}.`);
  }
  return Object.keys(range).length ? range : undefined;
}

export function parseSort(sortBy, sortOrder, allowedFields, defaultField = "createdAt") {
  const field = allowedFields.includes(sortBy) ? sortBy : defaultField;
  const order = String(sortOrder).toLowerCase() === "asc" ? "asc" : "desc";
  return { [field]: order };
}

export function csvEscape(value) {
  let str = String(value ?? "");
  if (/^[=+\-@]/.test(str)) str = `'${str}`;
  return `"${str.replaceAll('"', '""')}"`;
}

export function toCsv(headers, rows) {
  return [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
}

export function sendSuccess(res, payload, status = 200) {
  return res.status(status).json(payload);
}
