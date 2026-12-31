import { useState, useEffect } from "react";
export default function Avatar({ user }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [user.avatarUrl]);
  const initials = (user.name || user.username || "K")
    .split(/\s+/)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toLocaleUpperCase("tr-TR");
  return (
    <span className="account-avatar">
      {user.avatarUrl && !failed ? (
        <img src={user.avatarUrl} alt="" onError={() => setFailed(true)} />
      ) : (
        initials
      )}
    </span>
  );
}
