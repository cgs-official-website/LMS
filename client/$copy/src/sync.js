const API = "http://localhost:4000/api";
const versions = {};
const original = Storage.prototype.setItem;
let queue = Promise.resolve();

function send(key, value) {
  queue = queue.then(async () => {
    const r = await fetch(`${API}/data/${encodeURIComponent(key)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value, version: versions[key] || 0 }),
    });
    if (r.status === 409) {
      alert("Vera user data maathirukkaanga. Page reload aagum, marubadi try pannunga.");
      location.reload();
    } else if (r.ok) versions[key] = (await r.json()).version;
    else alert("Save aagala");
  }).catch(() => alert("Backend oda villai"));
}

try {
  const server = await (await fetch(`${API}/data`)).json();
  for (const [key, item] of Object.entries(server)) {
    original.call(localStorage, key, item.value);
    versions[key] = item.version;
  }
  Object.keys(localStorage).filter((k) => k.startsWith("lms") && !server[k]).forEach((k) => send(k, localStorage.getItem(k)));
  Storage.prototype.setItem = function (key, value) {
    if (this === localStorage && key.startsWith("lms") && this.getItem(key) !== value) send(key, value);
    original.call(this, key, value);
  };
} catch {
  alert("Backend start pannunga, apram reload pannunga.");
}