const labels = {
  "STAGE / SOUNDCHECK": "Scenă / soundcheck", "ARTIST GUEST": "Invitat artist",
  "BACKSTAGE": "Backstage", "AAA / All Access": "Acces complet",
  "Sent": "Trimisă", "Approved": "Aprobat", "Rejected": "Respins", "Revoked": "Revocat",
  "Pending": "în așteptare", "Checked-In": "Acces înregistrat", "On-Site": "La locație",
  "En Route": "Pe drum", "Not Arrived": "Nu a sosit", "On the Way": "în curs",
  "Delivered": "Livrată", "Requested": "Solicitat", "Confirmed": "Confirmat",
  "Alternative Proposed": "Alternativă propusă", "Ready in Green Room": "Pregătit în cabină",
  "Ready on Stage": "Pregătit pe scenă", "Showtime Urgent": "Urgent · spectacol",
  "Day": "Zi", "3 days": "3 zile", "Week": "Săptămână", "Agenda": "Listă",
  "Priority": "Prioritate", "Location": "Locație", "Recipient": "Destinatar",
  "Tags / category": "Taguri / categorie", "Notes": "Notițe", "Presence": "Prezență",
  "Personal call": "Ora de prezentare", "ETA": "Sosire estimată", "Stage": "Scenă",
  "Technical & Stage": "Tehnic & scenă", "Hospitality & Green Room": "Hospitality & cabine",
  "Wardrobe / Styling": "Garderobă / styling", "Content / Media": "Conținut / media",
  "Dancers": "Dansatori", "Production": "Producție", "Concert / Press": "Concert / presă", "Technical Crew": "Echipă tehnică", "PR / Media": "PR / media",
};
const passLabels = { Pending: "În așteptare", Approved: "Brățară emisă", "Checked-In": "Check-in făcut", Rejected: "Respins", Revoked: "Revocat" };
export const passStatus = (value) => passLabels[value] || value;
export const translate = (value) => typeof value === "string" ? labels[value] || value : value;
