import { CalendarDays, Clapperboard, FileText, MessageSquare, Star, Ticket, UserCog, Users } from "lucide-react";
import "./Guide.css";

const steps = [
  {
    icon: UserCog,
    title: "Eveniment și rol",
    text: "Alege evenimentul și rolul. Organizatorul coordonează evenimentul și accesul. Managerul se ocupă de program, echipă, invitați și rider. Echipa vede programul și propria acreditare.",
  },
  {
    icon: Clapperboard,
    title: "Run of Show",
    text: "Construiește desfășurătorul de scenă: cue-uri, durate la secundă, culori pe rând și coloane proprii. Organizatorul pornește fiecare cue cu GO. Afișare TV arată programul pe ecranul din culise.",
  },
  {
    icon: CalendarDays,
    title: "Calendar logistic",
    text: "Adaugă activități cu oră, locație și persoane. Trage o activitate ca să o muți, sau folosește Alt + săgeți. Din detaliile activității poți decala tot programul care urmează.",
  },
  {
    icon: Users,
    title: "Team",
    text: "Vezi echipa fiecărui artist într-o singură listă. Caută după nume, rol sau cod și filtrează după stare sau grup. Apasă pe stare ca să deschizi acreditarea cu QR.",
  },
  {
    icon: FileText,
    title: "Riders",
    text: "Încarcă riderul (PDF, DOC sau DOCX). Citește Word extrage textul local, iar Extrage cerințe folosește AI. Verifici cerințele înainte de import, apoi le schimbi starea pe foaia digitală.",
  },
  {
    icon: Ticket,
    title: "Invitați și Acces",
    text: "Managerul adaugă invitații și echipa artistului, în limita cotelor. Organizatorul primește cererile în Acces, le aprobă sau le respinge; la aprobare se emite brățara (QR), care poate fi scanată sau revocată.",
  },
  {
    icon: MessageSquare,
    title: "Cereri și Jurnal",
    text: "Deschide cererile echipei din butonul rotund din dreapta jos. Setezi prioritatea și destinatarul și urmărești răspunsurile. Jurnalul păstrează fiecare modificare.",
  },
];

export default function Guide() {
  return (
    <div className="guide">
      <div className="guide-hero">
        <span className="guide-mark"><Star aria-hidden="true" /></span>
        <h2>Ghid StarStage</h2>
        <p>Pentru echipa de producție: tot ce ai nevoie ca show-ul să meargă la secundă.</p>
      </div>
      <ol className="guide-steps">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title}>
            <span className="guide-icon"><Icon aria-hidden="true" /></span>
            <div>
              <h3><span className="guide-number">{String(i + 1).padStart(2, "0")}</span>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="guide-note">
        <strong>Despre această versiune</strong>
        <p>Datele sunt demonstrative, salvate doar în acest browser și sincronizate între filele lui. Rolurile și scanarea sunt simulate. Autentificarea, sincronizarea între dispozitive și criptarea pe server vor veni într-o versiune viitoare.</p>
      </div>
    </div>
  );
}
