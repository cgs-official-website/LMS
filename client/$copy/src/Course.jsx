import { useEffect, useRef, useState } from "react";

export function Watch({ id, storeKey, done, onDone }) {
  const box = useRef(null);
  const [percent, setPercent] = useState(0);
  const finish = useRef(onDone);
  finish.current = onDone;

  useEffect(() => {
    const key = `watch-${storeKey}-${id}`;
    const seen = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
    let player, timer;
    const start = () => {
      if (!window.YT?.Player) return;
      clearInterval(timer);
      const div = document.createElement("div");
      box.current.replaceChildren(div);
      player = new window.YT.Player(div, { videoId: id, width: "100%", height: "360" });
      timer = setInterval(() => {
        const total = player.getDuration?.();
        if (!total) return;
        if (player.getPlayerState() === 1) seen.add(Math.floor(player.getCurrentTime()));
        localStorage.setItem(key, JSON.stringify([...seen]));
        const p = Math.min(100, Math.round((seen.size * 100) / total));
        setPercent(p);
        if (p >= 90) finish.current();
      }, 1000);
    };
    if (window.YT?.Player) start();
    else {
      if (!document.getElementById("yt-api")) {
        const s = document.createElement("script");
        s.id = "yt-api";
        s.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(s);
      }
      timer = setInterval(start, 500);
    }
    return () => { clearInterval(timer); player?.destroy?.(); };
  }, [id, storeKey]);

  return (
    <div>
      <div ref={box} />
      <progress value={done ? 100 : percent} max="100" /> {done ? "Completed. Certificate ready." : `${percent}% watched (90% venum)`}
    </div>
  );
}

export function CourseDetails({ c }) {
  const rows = [
    ["Course", c.title], ["Instructor", c.by], ["Category", c.cat], ["Fee", Number(c.price) ? `₹${c.price}` : "Free"],
    ["Weeks", c.weeks], ["Start date", c.start], ["About", c.about], ["Outline", c.outline],
    ["Books", c.books], ["Certificate", c.certificate],
  ];
  return (
    <div>
      {rows.map(([k, v]) => <p key={k} className="pre"><b>{k}:</b> {v || "Not given"}</p>)}
      <p><b>Video:</b> {c.yt ? <a href={c.yt} target="_blank" rel="noreferrer">Open video</a> : "Not given"}</p>
      <p><b>PDF:</b> {c.notes ? <a href={c.notes} target="_blank" rel="noreferrer">Open PDF</a> : "Not given"}</p>
      <p><b>Uploaded files:</b> {c.files?.map((f) => f.name).join(", ") || "None"}</p>
    </div>
  );
}