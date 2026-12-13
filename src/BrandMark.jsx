import inkMark from "./assets/starstage-mark.png";
import lightMark from "./assets/starstage-mark-light.png";
import "./BrandMark.css";

// The StarStage "S" with its gold star: black ink on the light theme, white on the dark theme.
export default function BrandMark({ className = "" }) {
  return (
    <span className={"brand-mark " + className} aria-hidden="true">
      <img className="brand-mark-ink" src={inkMark} alt="" width="256" height="256" />
      <img className="brand-mark-light" src={lightMark} alt="" width="256" height="256" />
    </span>
  );
}
