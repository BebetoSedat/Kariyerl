import { useEffect, useRef, useState } from "react";
import "./enhancements.css";
export default function PageEffects({ children }) {
  const stage = useRef(null);
  const [route, setRoute] = useState(location.hash);
  useEffect(() => {
    const changed = () => {
      setRoute(location.hash);
    };
    let previousTarget, previousSignature, frame, animation;
    const enter = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const target = stage.current?.querySelector(
          ".career-site>main,.account-settings,.workspace>main,.kariyer-admin .content,.auth-form-panel,.boot-screen>h1",
        );
        if (!target) return;
        const signature =
          location.hash + "|" + (target.querySelector("h1")?.textContent || "");
        if (target === previousTarget && signature === previousSignature)
          return;
        previousTarget = target;
        previousSignature = signature;
        animation?.cancel();
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
          animation = target.animate(
            [
              { opacity: 0, transform: "translateY(14px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 480, easing: "cubic-bezier(.2,.7,.2,1)" },
          );
      });
    };
    const observer = new MutationObserver(enter);
    observer.observe(stage.current, { childList: true, subtree: true });
    enter();
    window.addEventListener("hashchange", changed);
    window.addEventListener("hashchange", enter);
    return () => {
      window.removeEventListener("hashchange", changed);
      window.removeEventListener("hashchange", enter);
      observer.disconnect();
      cancelAnimationFrame(frame);
      animation?.cancel();
    };
  }, []);
  return (
    <>
      <div key={route} className="route-progress" aria-hidden="true" />
      <div ref={stage} className="portal-stage">
        {children}
      </div>
    </>
  );
}
