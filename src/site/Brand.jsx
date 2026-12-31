import "./brand.css";
export function BrandMark({ className = "" }) {
  return (
    <img
      className={"kariyerly-mark " + className}
      src="/brand/kariyerly-mark.png"
      alt=""
      width="40"
      height="40"
    />
  );
}
export default function Brand() {
  return (
    <span className="kariyerly-brand">
      <BrandMark />
      <b>kariyerly</b>
    </span>
  );
}
