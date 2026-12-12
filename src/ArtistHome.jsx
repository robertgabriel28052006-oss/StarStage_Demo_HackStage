import { useState } from "react";
import { BedDouble, CalendarPlus, Check, Copy, KeyRound, LifeBuoy, MapPin, Navigation, Phone } from "lucide-react";
import "./ArtistHome.css";

const dial = (phone) => "tel:" + phone.replace(/[^+0-9]/g, "");

function icsFile(title, place, start, end) {
  const text = (s) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StarStage//RO",
    "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@starstage",
    "DTSTART;TZID=Europe/Bucharest:" + start,
    "DTEND;TZID=Europe/Bucharest:" + end,
    "SUMMARY:" + text(title),
    "LOCATION:" + text(place),
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export default function ArtistHome({ act, when }) {
  const [copied, setCopied] = useState(false);
  const stays = act.calls.filter((c) => c.category === "Cazare").toSorted((x, y) => x.at - y.at);
  const checkIn = stays.find((c) => /check-?in/i.test(c.name)) || stays[0];
  const checkOut = stays.find((c) => c.at > (checkIn?.at ?? 0) && /check-?out/i.test(c.name));
  const manager = act.contacts.find((p) => /tour manager|manager artist/i.test(p.role)) || act.contacts.find((p) => /manager/i.test(p.role));
  const backup = act.contacts.find((p) => p !== manager && /production|stage/i.test(p.role)) || act.contacts.find((p) => p !== manager);
  const address = checkIn ? [checkIn.place, checkIn.address].filter(Boolean).join(", ") : "";
  const maps = checkIn?.map || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address);

  async function copy() {
    await navigator.clipboard.writeText([address, checkIn.room].filter(Boolean).join(" · "));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  function download() {
    const end = checkOut ? when(checkOut.at).stamp : when(checkIn.at + checkIn.length).stamp;
    const blob = new Blob([icsFile("Cazare · " + (checkIn.place || checkIn.name), address, when(checkIn.at).stamp, end)], { type: "text/calendar" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "cazare-" + act.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".ics";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return <div className="artist-home">
    <section className="artist-stay" aria-label="Cazare">
      <div className="artist-home-title"><BedDouble /><h3>Cazare</h3></div>
      {checkIn ? <>
        <div className="artist-stay-when">
          <div><small>Check-in</small><strong>{when(checkIn.at).label}</strong></div>
          {checkOut && <div><small>Check-out</small><strong>{when(checkOut.at).label}</strong></div>}
        </div>
        <div className="artist-stay-where">
          <strong>{checkIn.place || checkIn.name}</strong>
          {checkIn.address && <span><MapPin />{checkIn.address}</span>}
          {checkIn.room && <span><KeyRound />{checkIn.room}</span>}
          {checkIn.note && <p>{checkIn.note}</p>}
        </div>
        <div className="artist-stay-actions">
          <a className="button primary" href={maps} target="_blank" rel="noreferrer"><Navigation />Deschide în Hărți</a>
          <button onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? "Copiat" : "Copiază adresa și PIN-ul"}</button>
          <button onClick={download}><CalendarPlus />Adaugă în calendar</button>
        </div>
      </> : <p className="artist-home-empty">Managerul nu a adăugat încă detaliile de cazare.</p>}
    </section>
    <section className="artist-contact" aria-label="Contact">
      <div className="artist-home-title"><Phone /><h3>Ai nevoie de ceva?</h3></div>
      {manager ? <a className="artist-call" href={dial(manager.phone)}>
        <span><small>Vorbește cu managerul</small><strong>{manager.name}</strong><em>{manager.phone}</em></span><Phone />
      </a> : <p className="artist-home-empty">Niciun manager setat.</p>}
      {backup && <a className="artist-fallback" href={dial(backup.phone)}>
        <LifeBuoy />
        <span><small>Managerul nu răspunde? Contact alternativ</small><strong>{backup.name} · {backup.role}</strong><em>{backup.phone}</em></span>
      </a>}
    </section>
  </div>;
}
