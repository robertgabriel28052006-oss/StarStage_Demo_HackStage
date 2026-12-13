import { useId } from "react";
import { Info } from "lucide-react";
import "./InfoTip.css";

// Explanatory text on demand: visible on hover and keyboard focus, read by screen readers through aria-describedby.
export default function InfoTip({ text, label = "Informații" }) {
  const id = useId();
  return <span className="info-tip">
    <button type="button" aria-label={label} aria-describedby={id}><Info aria-hidden="true" /></button>
    <span role="tooltip" id={id}>{text}</span>
  </span>;
}
