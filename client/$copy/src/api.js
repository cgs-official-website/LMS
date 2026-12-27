const BASE = "http://localhost:4000/api/data";

export async function saveRecord(module, data) {
  const res = await fetch(`${BASE}/${module}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Save failed");
  return res.json();
}

export async function getRecords(module) {
  const res = await fetch(`${BASE}/${module}`);
  if (!res.ok) throw new Error("Load failed");
  return res.json();
}