import { useEffect, useRef, useState } from "react";
import { Camera, Upload, Trash2 } from "lucide-react";
import Avatar from "./Avatar.jsx";
export default function AvatarUploader({ user }) {
  const [file, setFile] = useState(null),
    [preview, setPreview] = useState(""),
    [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState(null);
  const picker = useRef(null);
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  function choose(e) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    setFeedback(null);
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(picked.type) ||
      picked.size > 2 * 1024 * 1024
    ) {
      setFeedback({
        error: true,
        text: "En fazla 2 MB boyutunda PNG, JPEG veya WebP fotoğraf seç.",
      });
      return;
    }
    setFile(picked);
  }
  async function save(remove = false) {
    setBusy(true);
    setFeedback(null);
    try {
      let image;
      if (!remove) {
        const bitmap = await createImageBitmap(file);
        try {
          if (bitmap.width > 4096 || bitmap.height > 4096)
            throw Error("Fotoğraf en fazla 4096 × 4096 piksel olabilir.");
          const scale = Math.min(512 / bitmap.width, 512 / bitmap.height, 1),
            canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          canvas
            .getContext("2d")
            .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          image = await new Promise((resolve) =>
            canvas.toBlob(resolve, "image/webp", 0.88),
          );
          if (!image) throw Error("Fotoğraf hazırlanamadı.");
        } finally {
          bitmap.close();
        }
      }
      const r = await fetch("/api/auth/avatar", {
        method: remove ? "DELETE" : "PUT",
        headers: remove ? {} : { "Content-Type": image.type },
        body: remove ? undefined : image,
      });
      const d = await r.json();
      if (r.status === 401) window.dispatchEvent(new Event("session-expired"));
      if (!r.ok) throw Error(d.error || "Fotoğraf kaydedilemedi.");
      setFile(null);
      window.dispatchEvent(new Event("account-updated"));
      setFeedback({
        text:
          d.warning ||
          (remove
            ? "Profil fotoğrafın kaldırıldı."
            : "Profil fotoğrafın güncellendi."),
      });
    } catch (e) {
      setFeedback({
        error: true,
        text: e.message?.includes("source image")
          ? "Bu dosya okunabilir bir fotoğraf değil. Başka bir dosya seç."
          : e.message,
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="avatar-uploader">
      <div className="avatar-editor-preview">
        {preview ? (
          <img src={preview} alt="Seçilen profil fotoğrafının ön izlemesi" />
        ) : (
          <Avatar user={user} />
        )}
        <span className="avatar-camera">
          <Camera size={14} />
        </span>
      </div>
      <div className="avatar-editor-controls">
        <strong>Profil fotoğrafın</strong>
        <p>PNG, JPEG veya WebP · En fazla 2 MB</p>
        <input
          ref={picker}
          className="avatar-file-input"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Profil fotoğrafı seç"
          onChange={choose}
        />
        <div className="avatar-editor-actions">
          <button
            type="button"
            disabled={busy}
            onClick={() => picker.current.click()}
          >
            <Upload size={14} /> Fotoğraf seç
          </button>
          {file && (
            <button type="button" disabled={busy} onClick={() => save()}>
              {busy ? "Yükleniyor…" : "Fotoğrafı kaydet"}
            </button>
          )}
          {user.avatarUrl && !file && (
            <button
              className="avatar-remove"
              type="button"
              disabled={busy}
              onClick={() => save(true)}
            >
              <Trash2 size={14} /> Kaldır
            </button>
          )}
          {file && !busy && (
            <button
              type="button"
              className="avatar-remove"
              onClick={() => setFile(null)}
            >
              Vazgeç
            </button>
          )}
        </div>
      </div>
      {feedback && (
        <p
          className={
            "account-settings-feedback " + (feedback.error ? "error" : "")
          }
          role={feedback.error ? "alert" : "status"}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
