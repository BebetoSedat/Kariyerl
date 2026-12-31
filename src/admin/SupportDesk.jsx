import { useEffect, useState } from "react";
import { Send, Users } from "lucide-react";
async function call(url, body) {
  const r = await fetch("/api/" + url, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json();
  if (r.status === 401) window.dispatchEvent(new Event("session-expired"));
  if (!r.ok) throw Error(d.message || "Destek bağlantısı kurulamadı.");
  return d;
}
export function AdminPresence() {
  const [users, setUsers] = useState([]),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      call("admin/presence")
        .then((d) => {
          if (active) {
            setUsers(d.users);
            setError("");
          }
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    };
    load();
    const timer = setInterval(load, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  return (
    <aside className="ka-presence">
      <div>
        <Users size={17} />
        <strong>
          Aktif hesaplar <span>{users.length}</span>
        </strong>
        <small>Son 90 saniyede görünür sayfa · 10 sn arayla güncellenir</small>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <ul>
          {users.map((u) => (
            <li key={u.id}>
              <span className="ka-live-dot" />
              <span>{u.name}</span>
              <small>{u.page}</small>
            </li>
          ))}
        </ul>
      )}
      {!users.length && !error && <p>Şu anda etkin hesap görünmüyor.</p>}
    </aside>
  );
}
export function AdminConversation({ id, onReply }) {
  const [replies, setReplies] = useState([]),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setReplies([]);
    setText("");
    const load = () => {
      if (document.visibilityState !== "visible") return;
      call("support/threads/" + id)
        .then((d) => {
          if (active) setReplies(d.replies);
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    };
    load();
    const timer = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id]);
  async function send(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = await call("support/threads/" + id + "/replies", {
        message: text,
      });
      setReplies(d.replies);
      setText("");
      onReply?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ka-conversation">
      <h3>Görüşme yanıtları</h3>
      <div aria-live="polite">
        {replies.map((r) => (
          <article key={r.id} className={r.role === "admin" ? "is-team" : ""}>
            <small>
              {r.role === "admin" ? "Destek ekibi" : r.name} ·{" "}
              {new Date(r.createdAt).toLocaleString("tr-TR")}
            </small>
            <p>{r.message}</p>
          </article>
        ))}
      </div>
      {!replies.length && (
        <p>Henüz yanıt yok. Kullanıcı yanıtını destek kutusundan görebilir.</p>
      )}
      <form onSubmit={send}>
        <label className="ka-field">
          Kullanıcıya yanıtın
          <textarea
            className="form-control"
            rows={3}
            minLength={3}
            maxLength={2000}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        <button
          className="btn ka-primary"
          disabled={busy || text.trim().length < 3}
        >
          {busy ? "Gönderiliyor…" : "Yanıtı gönder"} <Send size={14} />
        </button>
      </form>
    </div>
  );
}
