import { useEffect, useMemo, useState } from "react"
import { supabase } from "./supabase"

const LEISTUNGEN = [
  "Fachgerechte Glass-/ & Rahmenreinigung, beidseitig",
  "Treppenhausreinigung",
  "Grundreinigung",
  "Büroreinigung",
  "Wohnungsreinigung",
  "Badreinigung",
  "Küchengrundreinigung",
  "Sonstiges",
]

const PINK_DARK = "#db2777"
const PINK_MAIN = "#ec4899"
const PINK_SOFT = "#f9a8d4"
const PINK_BORDER = "#f3a4c8"
const PINK_BG = "#fff7fb"
const PINK_CARD = "#fff1f7"

const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

const writeStorage = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value))
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`
}

const thisMonth = () => today().slice(0, 7)

const timestamp = () =>
  new Date().toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

const euro = (value) =>
  new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(Number(value || 0))

const formatCustomerNo = (value) => {
  const digits = String(value || "").replace(/\D/g, "")
  if (!digits) return ""
  return digits.slice(0, 3).padStart(3, "0")
}

const nextCustomerNo = (kunden) => {
  const nums = kunden
    .map((k) => parseInt(String(k.kundennummer || "").replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n))
  return String(nums.length ? Math.max(...nums) + 1 : 1).padStart(3, "0")
}

const nextInvoiceNo = (rechnungen) => {
  const year = new Date().getFullYear()
  const count =
    rechnungen.filter((r) => String(r.datum || "").startsWith(String(year))).length + 1
  return `RE-${year}-${String(count).padStart(3, "0")}`
}

const navButton = (active) => ({
  textAlign: "left",
  backgroundColor: active ? PINK_DARK : "#ffffff",
  color: active ? "white" : "#1f2937",
  border: `1px solid ${PINK_BORDER}`,
  borderRadius: "10px",
  padding: "12px 14px",
  cursor: "pointer",
  fontWeight: "bold",
})

export default function App() {
  const [menuOffen, setMenuOffen] = useState(false)
  const [aktiveSeite, setAktiveSeite] = useState("start")

  const [user, setUser] = useState(null)
  const [profil, setProfil] = useState(null)
  const [loginName, setLoginName] = useState("")
  const [loginPasswort, setLoginPasswort] = useState("")

  const [verlauf, setVerlauf] = useState([])

  const [kunden, setKunden] = useState([])
  const [rechnungen, setRechnungen] = useState([])

  const [kundennummer, setKundennummer] = useState("")
  const [name, setName] = useState("")
  const [strasse, setStrasse] = useState("")
  const [ort, setOrt] = useState("")
  const [email, setEmail] = useState("")
  const [telefon, setTelefon] = useState("")
  const [kundenSuche, setKundenSuche] = useState("")

  const [editKundeId, setEditKundeId] = useState(null)
  const [editKunde, setEditKunde] = useState({
    kundennummer: "",
    name: "",
    strasse: "",
    ort: "",
    email: "",
    telefon: "",
  })

  const [ausgewaehlterKunde, setAusgewaehlterKunde] = useState("")
  const [leistungsAuswahl, setLeistungsAuswahl] = useState("")
  const [eigeneLeistung, setEigeneLeistung] = useState("")
  const [preis, setPreis] = useState("")
  const [rechnungsdatum, setRechnungsdatum] = useState(today())
  const [notiz, setNotiz] = useState("")

  const [rechnungenMonatFilter, setRechnungenMonatFilter] = useState(thisMonth())
  const [einnahmenMonatFilter, setEinnahmenMonatFilter] = useState(thisMonth())
  const [rechnungsSuche, setRechnungsSuche] = useState("")
  const [verlaufSuche, setVerlaufSuche] = useState("")
const [verlaufFilter, setVerlaufFilter] = useState("alle")

  const [zahlungModalOffen, setZahlungModalOffen] = useState(false)
  const [aktiveRechnungId, setAktiveRechnungId] = useState(null)
  const [zahlungDatum, setZahlungDatum] = useState(today())
  const [zahlungBetrag, setZahlungBetrag] = useState("")
  const [zahlungNotiz, setZahlungNotiz] = useState("")

  const [sichtbarePw, setSichtbarePw] = useState({})
  const [editPwId, setEditPwId] = useState(null)
  const [neuesPasswort, setNeuesPasswort] = useState("")
  const [neuerBenutzerName, setNeuerBenutzerName] = useState("")
  const [neuesBenutzerPasswort, setNeuesBenutzerPasswort] = useState("")
  const [neueBenutzerRolle, setNeueBenutzerRolle] = useState("admin")

  const istEingeloggt = !!user && !!profil
  const istAdmin = profil?.rolle === "admin" || profil?.rolle === "superadmin"
  const istSuperadmin = profil?.rolle === "superadmin"
  const istMitarbeiter = profil?.rolle === "mitarbeiter"

  const darfKundenSehen = istAdmin || istMitarbeiter
  const darfKundenLoeschen = istAdmin
  const darfRechnungenErstellen = istAdmin || istMitarbeiter
  const darfRechnungenEinsehen = istAdmin || istMitarbeiter
  const darfRechnungenStornieren = istAdmin || istMitarbeiter
  const darfZahlungenErfassen = istAdmin || istMitarbeiter
  const darfEinnahmenSehen = istAdmin

  useEffect(() => {
  async function loadKunden() {
    const { data, error } = await supabase
      .from("kunden")
      .select("*")
      .order("name", { ascending: true })

    if (error) {
      console.error("Fehler beim Laden der Kunden:", error.message)
      return
    }

    setKunden(data || [])
  }

  if (user) {
    loadKunden()
  }
}, [user])

useEffect(() => {
  const loadRechnungen = async () => {
    const { data, error } = await supabase
      .from("rechnungen")
      .select("*")
      .order("datum", { ascending: false })

    if (error) {
      console.error("Rechnungen Fehler:", error.message)
      return
    }

    setRechnungen(data || [])
  }

  if (user && profil) {
    loadRechnungen()
  }
}, [user, profil])

useEffect(() => {
  const loadVerlauf = async () => {
    const { data, error } = await supabase
      .from("verlauf")
      .select("*")
      .order("zeit", { ascending: false })

    if (error) {
      console.error("Verlauf Fehler:", error.message)
      return
    }

    setVerlauf(data || [])
  }

  if (user && profil) {
    loadVerlauf()
  }
}, [user, profil])

useEffect(() => {
  const loadVerlauf = async () => {
    const { data, error } = await supabase
      .from("verlauf")
      .select("*")
      .order("zeit", { ascending: false })

    if (error) {
      console.error("Verlauf Fehler:", error.message)
      return
    }

    setVerlauf(data || [])
  }

  if (user && profil) {
    loadVerlauf()
  }
}, [user, profil])

useEffect(() => {
  let aktiv = true

  const ladeProfil = async (sessionUser) => {
    try {
      if (!aktiv) return

      if (!sessionUser) {
        setUser(null)
        setProfil(null)
        return
      }

      setUser(sessionUser)

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", sessionUser.id)
        .maybeSingle()

      if (!aktiv) return

      if (profileError) {
        console.error("Profil-Fehler:", profileError.message)
        setProfil(null)
      } else {
        setProfil(profileData || null)
      }
    } catch (err) {
      console.error("Auth/Ladefehler:", err)
      if (!aktiv) return
      setUser(null)
      setProfil(null)
    } finally {
      if (aktiv) {
  
      }
    }
  }

  const init = async () => {
    setTimeout(() => {
}, 1000)

    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession()

      if (!aktiv) return

      if (error) {
        console.error("Session-Fehler:", error.message)
        setUser(null)
        setProfil(null)
        return
      }

      await ladeProfil(session?.user ?? null)
    } catch (err) {
      console.error("Init-Fehler:", err)
      if (!aktiv) return
      setUser(null)
      setProfil(null)
    }
  }

  init()

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!aktiv) return
    await ladeProfil(session?.user ?? null)
  })

  return () => {
    aktiv = false
    subscription.unsubscribe()
  }
}, [])

  useEffect(() => {
    if (aktiveSeite === "kunden" && !editKundeId && !kundennummer) {
      setKundennummer(nextCustomerNo(kunden))
    }
  }, [aktiveSeite, kunden, editKundeId, kundennummer])

  const kundenSortiert = useMemo(
    () => [...kunden].sort((a, b) => a.name.localeCompare(b.name, "de")),
    [kunden]
  )

  const kundenGefiltert = useMemo(() => {
    const s = kundenSuche.trim().toLowerCase()
    if (!s) return kundenSortiert
    return kundenSortiert.filter(
      (k) =>
        String(k.name || "").toLowerCase().includes(s) ||
        String(k.kundennummer || "").toLowerCase().includes(s)
    )
  }, [kundenSortiert, kundenSuche])

  const rechnungenSortiert = useMemo(
    () =>
      [...rechnungen].sort((a, b) => {
        const cmp = String(b.datum || "").localeCompare(String(a.datum || ""))
        return cmp || b.id - a.id
      }),
    [rechnungen]
  )

  const rechnungenImMonat = useMemo(
    () =>
      rechnungenSortiert.filter((r) =>
        String(r.datum || "").startsWith(rechnungenMonatFilter)
      ),
    [rechnungenSortiert, rechnungenMonatFilter]
  )

  const rechnungenGefiltert = useMemo(() => {
    const s = rechnungsSuche.trim().toLowerCase()
    if (!s) return rechnungenImMonat
    return rechnungenImMonat.filter(
      (r) =>
        String(r.kunde || "").toLowerCase().includes(s) ||
        String(r.kundennummer || "").toLowerCase().includes(s) ||
        String(r.nummer || "").toLowerCase().includes(s)
    )
  }, [rechnungenImMonat, rechnungsSuche])

  const einnahmenImMonat = useMemo(
    () =>
      rechnungen
        .filter(
          (r) =>
            (r.status === "gezahlt" || r.status === "teilweise bezahlt") &&
            r.zahlungsdatum?.startsWith(einnahmenMonatFilter)
        )
        .sort((a, b) =>
          String(b.zahlungsdatum || "").localeCompare(String(a.zahlungsdatum || ""))
        ),
    [rechnungen, einnahmenMonatFilter]
  )

  const gesamtEinnahmen = useMemo(
    () => einnahmenImMonat.reduce((sum, r) => sum + Number(r.zahlungsbetrag || 0), 0),
    [einnahmenImMonat]
  )

  const verlaufEintraege = useMemo(() => {
  let eintraege = [...verlauf]

  if (verlaufFilter !== "alle") {
    eintraege = eintraege.filter((e) => e.typ === verlaufFilter)
  }

  const suche = verlaufSuche.trim().toLowerCase()

  if (suche) {
    eintraege = eintraege.filter((e) =>
      `${e.titel} ${e.aktion} ${e.user_name} ${e.extra || ""}`
        .toLowerCase()
        .includes(suche)
    )
  }

  return eintraege
}, [verlauf, verlaufFilter, verlaufSuche])

  const suche = verlaufSuche.toLowerCase()

  const kundenAnzahl = kunden.length
  const offeneRechnungenAnzahl = rechnungen.filter((r) => r.status === "offen").length
  const bezahlteRechnungenAnzahl = rechnungen.filter((r) => r.status === "gezahlt").length

  const go = (seite) => {
    setAktiveSeite(seite)
    setMenuOffen(false)
  }

  const protokoll = (aktion, extra = {}) => ({
    aktion,
    user: user?.name || "Unbekannt",
    zeit: timestamp(),
    ...extra,
  })

  async function login() {
  console.log("LOGIN START", loginName, loginPasswort)
  console.log("SUPABASE URL", import.meta.env.VITE_SUPABASE_URL)
  console.log(
  "SUPABASE KEY START",
  import.meta.env.VITE_SUPABASE_ANON_KEY?.slice(0, 25)
)

  try {
    const result = await Promise.race([
      supabase.auth.signInWithPassword({
        email: loginName.trim(),
        password: loginPasswort,
      }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("LOGIN TIMEOUT")), 8000)
      ),
    ])

    console.log("LOGIN RESPONSE", result)

    if (result.error) {
      alert(result.error.message)
      return
    }

    console.log("LOGIN OK")

    setLoginName("")
    setLoginPasswort("")
    setAktiveSeite("start")
  } catch (err) {
  console.error("LOGIN CATCH", err, err?.message, err?.stack)
  alert("LOGIN CATCH: " + String(err?.message || err))
 }
}

  async function logout() {
  const { error } = await supabase.auth.signOut({ scope: "local" })

  if (error) {
    alert(error.message)
    return
  }

  setUser(null)
  setProfil(null)
  setMenuOffen(false)
  setAktiveSeite("start")
}

async function logEvent({ typ, titel, aktion, extra = "" }) {
  if (!user) return

  const name = profil?.name?.trim()
  const email = user?.email?.trim() || ""
  const anzeigeName = name ? `${name} (${email})` : email || "Unbekannt"

  const { error } = await supabase.from("verlauf").insert({
    typ,
    titel,
    aktion,
    extra,
    user_id: user.id,
    user_name: anzeigeName,
  })

  if (error) {
    console.error("Verlauf speichern Fehler:", error.message)
    return
  }

  const { data } = await supabase
    .from("verlauf")
    .select("*")
    .order("zeit", { ascending: false })

  setVerlauf(data || [])
}

  async function kundeSpeichern() {
  const nr = formatCustomerNo(kundennummer)

  if (!nr) {
    alert("Bitte eine gültige Kundennummer eingeben.")
    return
  }

  if (!name.trim()) {
    alert("Bitte einen Kundennamen eingeben.")
    return
  }

  const { error } = await supabase.from("kunden").insert({
    kundennummer: nr,
    name: name.trim(),
    strasse: strasse.trim(),
    ort: ort.trim(),
    email: email.trim(),
    telefon: telefon.trim(),
    created_by: user.id,
    updated_by: user.id,
  })

  if (error) {
    alert(error.message)
    return
  }

  const { data } = await supabase
    .from("kunden")
    .select("*")
    .order("name", { ascending: true })

  setKunden(data || [])

  setKundennummer(nextCustomerNo(data || []))
  setName("")
  setStrasse("")
  setOrt("")
  setEmail("")
  setTelefon("")
}

  async function kundeLoeschen(id) {
  const kunde = kunden.find((k) => k.id === id)

  if (!window.confirm(`Kunde "${kunde?.name || ""}" wirklich löschen?`)) {
    return
  }

  const { error } = await supabase.from("kunden").delete().eq("id", id)

  if (error) {
    alert(error.message)
    return
  }

  const { data } = await supabase
    .from("kunden")
    .select("*")
    .order("name", { ascending: true })

  setKunden(data || [])
}

  function bearbeitungStarten(kunde) {
    setEditKundeId(kunde.id)
    setEditKunde({
      kundennummer: kunde.kundennummer || "",
      name: kunde.name || "",
      strasse: kunde.strasse || "",
      ort: kunde.ort || "",
      email: kunde.email || "",
      telefon: kunde.telefon || "",
    })
  }

  function bearbeitungAbbrechen() {
    setEditKundeId(null)
    setEditKunde({
      kundennummer: "",
      name: "",
      strasse: "",
      ort: "",
      email: "",
      telefon: "",
    })
  }

  async function kundeBearbeitetSpeichern(id) {
  const nr = formatCustomerNo(editKunde.kundennummer)

  if (!nr) {
    alert("Bitte eine gültige Kundennummer eingeben.")
    return
  }

  if (!editKunde.name.trim()) {
    alert("Bitte einen Kundennamen eingeben.")
    return
  }

  const { error } = await supabase
    .from("kunden")
    .update({
      kundennummer: nr,
      name: editKunde.name.trim(),
      strasse: editKunde.strasse.trim(),
      ort: editKunde.ort.trim(),
      email: editKunde.email.trim(),
      telefon: editKunde.telefon.trim(),
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (error) {
    alert(error.message)
    return
  }

  const { data } = await supabase
    .from("kunden")
    .select("*")
    .order("name", { ascending: true })

  setKunden(data || [])
  bearbeitungAbbrechen()
}

  async function rechnungSpeichern() {
  let leistung = leistungsAuswahl

  if (leistung === "Sonstiges") {
    if (!eigeneLeistung.trim()) {
      alert("Bitte eine eigene Leistung eingeben.")
      return
    }
    leistung = eigeneLeistung.trim()
  }

  if (!ausgewaehlterKunde || !leistung || !preis || !rechnungsdatum) {
    alert("Bitte alle Pflichtfelder ausfüllen.")
    return
  }

  const kundeObjekt = kunden.find(
    (k) => `${k.kundennummer} - ${k.name}` === ausgewaehlterKunde
  )

  const nummer = nextInvoiceNo(rechnungen)

  const { error } = await supabase.from("rechnungen").insert({
    nummer,
    kunde_id: kundeObjekt?.id || null,
    kundennummer: kundeObjekt?.kundennummer || "",
    kunde: kundeObjekt?.name || ausgewaehlterKunde,
    leistung,
    preis: Number(String(preis).replace(",", ".")),
    datum: rechnungsdatum,
    notiz: notiz.trim(),
    status: "offen",
    zahlungsdatum: null,
    zahlungsbetrag: 0,
    zahlungsnotiz: "",
    created_by: user.id,
    updated_by: user.id,
  })

  if (error) {
    alert(error.message)
    return
  }

  await logEvent({
  typ: "rechnung",
  titel: nummer,
  aktion: "Rechnung erstellt",
  extra: kundeObjekt?.name || ausgewaehlterKunde,
})

  const { data } = await supabase
    .from("rechnungen")
    .select("*")
    .order("datum", { ascending: false })

  setRechnungen(data || [])

  setAusgewaehlterKunde("")
  setLeistungsAuswahl("")
  setEigeneLeistung("")
  setPreis("")
  setRechnungsdatum(today())
  setNotiz("")
  setAktiveSeite("rechnungen")
}

  function zahlungErfassenStarten(rechnung) {
    setAktiveRechnungId(rechnung.id)
    setZahlungDatum(today())
    const bereits = Number(rechnung.zahlungsbetrag || 0)
    const rest = Math.max(Number(rechnung.preis || 0) - bereits, 0)
    setZahlungBetrag(rest > 0 ? String(rest) : "")
    setZahlungNotiz("")
    setZahlungModalOffen(true)
  }

  function zahlungErfassenSchliessen() {
    setZahlungModalOffen(false)
    setAktiveRechnungId(null)
    setZahlungDatum(today())
    setZahlungBetrag("")
    setZahlungNotiz("")
  }

  async function zahlungSpeichern() {
  if (!aktiveRechnungId) return

  if (!zahlungDatum) {
    alert("Bitte ein Zahlungsdatum eingeben.")
    return
  }

  if (!zahlungBetrag || Number(String(zahlungBetrag).replace(",", ".")) <= 0) {
    alert("Bitte einen gültigen Zahlungsbetrag eingeben.")
    return
  }

  const aktuelleRechnung = rechnungen.find((r) => r.id === aktiveRechnungId)

  if (!aktuelleRechnung) {
    alert("Rechnung nicht gefunden.")
    return
  }

  const bisher = Number(aktuelleRechnung.zahlungsbetrag || 0)
  const neu = Number(String(zahlungBetrag).replace(",", "."))
  const gesamt = bisher + neu
  const status =
    gesamt >= Number(aktuelleRechnung.preis || 0) ? "gezahlt" : "teilweise bezahlt"

    console.log("ZAHLUNG START", {
  aktiveRechnungId,
  aktuelleRechnung,
  zahlungDatum,
  zahlungBetrag,
})

  const { error } = await supabase
    .from("rechnungen")
    .update({
      status,
      zahlungsdatum: zahlungDatum,
      zahlungsbetrag: gesamt,
      zahlungsnotiz: zahlungNotiz.trim(),
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", aktiveRechnungId)

    console.log("ZAHLUNG ERROR", error)

  if (error) {
    alert(error.message)
    return
  }

  await logEvent({
  typ: "rechnung",
  titel: aktuelleRechnung.nummer,
  aktion: "Zahlung erfasst",
  extra: `${neu} €`,
})

  const { data } = await supabase
    .from("rechnungen")
    .select("*")
    .order("datum", { ascending: false })

  setRechnungen(data || [])
  zahlungErfassenSchliessen()
}

  async function rechnungStornieren(id) {
  if (!window.confirm("Diese Rechnung wirklich stornieren?")) {
    return
  }

  const rechnung = rechnungen.find((r) => r.id === id)

  const { error } = await supabase
    .from("rechnungen")
    .update({
      status: "storniert",
      storniert_am: today(),
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (error) {
    alert(error.message)
    return
  }

  await logEvent({
  typ: "rechnung",
  titel: rechnung?.nummer || "Unbekannt",
  aktion: "Rechnung storniert",
  extra: rechnung?.kunde || "",
})

  const { data } = await supabase
    .from("rechnungen")
    .select("*")
    .order("datum", { ascending: false })

  setRechnungen(data || [])
}

  async function rechnungLoeschen(id) {
  if (!window.confirm("Diese Rechnung wirklich löschen?")) {
    return
  }

  const rechnung = rechnungen.find((r) => r.id === id)

  const { error } = await supabase
    .from("rechnungen")
    .delete()
    .eq("id", id)

  if (error) {
    console.error("Löschen Fehler:", error.message)
    alert(error.message)
    return
  }

  // Verlauf nur versuchen, aber Löschen nicht kaputt machen
  try {
    await logEvent({
      typ: "rechnung",
      titel: rechnung?.nummer || "Unbekannt",
      aktion: "Rechnung gelöscht",
      extra: rechnung?.kunde || "",
    })
  } catch (e) {
    console.error("Verlauf Fehler beim Löschen:", e)
  }

  const { data, error: reloadError } = await supabase
    .from("rechnungen")
    .select("*")
    .order("datum", { ascending: false })

  if (reloadError) {
    console.error("Reload Fehler:", reloadError.message)
    return
  }

  setRechnungen(data || [])
}

  function rechnungDrucken(rechnung) {
    const popup = window.open("", "_blank", "width=1000,height=1200")
    if (!popup) {
      alert("Pop-up wurde blockiert. Bitte erlaube Pop-ups für diese Seite.")
      return
    }

    const kundeObjekt = kunden.find((k) => k.id === rechnung.kunde_id)
    const kundenName = kundeObjekt?.name || rechnung.kunde || ""
    const kundenNummer = kundeObjekt?.kundennummer || rechnung.kundennummer || ""
    const kundenStrasse = kundeObjekt?.strasse || ""
    const kundenOrt = kundeObjekt?.ort || ""
    const kundenEmail = kundeObjekt?.email || ""
    const kundenTelefon = kundeObjekt?.telefon || ""
    const offen = Math.max(Number(rechnung.preis || 0) - Number(rechnung.zahlungsbetrag || 0), 0)

    popup.document.open()
    popup.document.write(`
  <html>
    <head>
      <title>Rechnung ${rechnung.nummer}</title>
      <style>
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          font-family: Arial, sans-serif;
          background: #eef4ff;
          color: #1f2937;
          font-size: 14px;
        }

        .toolbar {
          position: sticky;
          top: 0;
          z-index: 10;
          background: #0f172a;
          padding: 16px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .toolbar-title {
          color: white;
          font-size: 18px;
          font-weight: bold;
        }

        .print-btn {
          background: #2563eb;
          color: white;
          border: none;
          border-radius: 12px;
          padding: 12px 18px;
          font-size: 14px;
          font-weight: bold;
          cursor: pointer;
        }

        .page {
          max-width: 780px;
          margin: 6px auto;
          background: white;
          border-radius: 22px;
          padding: 18px 20px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.12);
          border: 2px solid #bfdbfe;
        }

        .top {
          display: flex;
          justify-content: space-between;
          gap: 30px;
          margin-bottom: 36px;
        }

        .company {
          flex: 1;
        }

        .company h1 {
          margin: 0 0 14px 0;
          font-size: 24px;
          line-height: 1.2;
          color: #2563eb;
        }

        .company p {
          margin: 4px 0;
          color: #334155;
          line-height: 1.5;
          font-size: 13px;
        }

        .invoice-meta {
          width: 290px;
          background: #f8fbff;
          border: 1px solid #cbd5e1;
          border-radius: 16px;
          padding: 18px;
        }

        .invoice-meta h2 {
          margin: 0 0 14px 0;
          font-size: 24px;
          color: #0f172a;
        }

        .invoice-meta p {
          margin: 8px 0;
          color: #334155;
        }

        .section {
          margin-top: 8px;
        }

        .section-title {
          margin-bottom: 10px;
          font-size: 14px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #2563eb;
          font-weight: bold;
        }

        .box {
          background: #f8fbff;
          border: 1px solid #cbd5e1;
          border-radius: 16px;
          padding: 8px 10px;
        }

        .box p {
          margin: 6px 0;
          color: #334155;
          line-height: 1.5;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 8px;
        }

        thead th {
          background: #0f172a;
          color: white;
          text-align: left;
          padding: 8px;
          font-size: 13px;
        }

        tbody td {
          padding: 8px;
          border-bottom: 1px solid #e2e8f0;
          color: #1f2937;
          font-size: 13px;
        }

        .summary-wrap {
          display: flex;
          justify-content: flex-end;
          margin-top: 18px;
        }

        .summary-box {
          min-width: 320px;
          background: #eff6ff;
          border: 1px solid #93c5fd;
          border-radius: 16px;
          padding: 12px;
        }

        .summary-box p {
          margin: 8px 0;
          color: #1e3a8a;
          font-size: 16px;
        }

        .summary-box .gesamt {
          font-size: 18px;
          font-weight: bold;
          margin-top: 12px;
        }

        .footer {
          margin-top: 12px;
          padding-top: 8px;
          border-top: 1px solid #e2e8f0;
          color: #64748b;
          font-size: 10px;
          line-height: 1.3;
        }

        @media print {
          body {
            background: white;
          }

          .toolbar {
            display: none;
          }

          .page {
            margin: 0;
            max-width: 100%;
            border-radius: 0;
            border: none;
            box-shadow: none;
            padding: 14px 16px;
          }
        }
      </style>
    </head>
    <body>
      <div class="toolbar">
        <div class="toolbar-title">Rechnung ${rechnung.nummer}</div>
        <button class="print-btn" onclick="window.print()">Drucken / Als PDF speichern</button>
      </div>

      <div class="page">
        <div class="top">
          <div class="company">
            <h1>M&amp;M Glass-/ &amp; Gebäudereinigung</h1>
            <p><strong>Ramona Horsten</strong></p>
            <p>Am Hülserhof 67b</p>
            <p>41065 Mönchengladbach</p>
          </div>

          <div class="invoice-meta">
            <h2>Rechnung</h2>
            <p><strong>Rechnungsnummer:</strong> ${rechnung.nummer}</p>
            <p><strong>Rechnungsdatum:</strong> ${rechnung.datum}</p>
            <p><strong>Status:</strong> ${rechnung.status}</p>
            ${rechnung.zahlungsdatum ? `<p><strong>Zahlungsdatum:</strong> ${rechnung.zahlungsdatum}</p>` : ""}
          </div>
        </div>

        <div class="section">
          <div class="section-title">Rechnung an</div>
          <div class="box">
            <p><strong>${kundenNummer ? `${kundenNummer} - ` : ""}${kundenName}</strong></p>
            ${kundenStrasse ? `<p>${kundenStrasse}</p>` : ""}
            ${kundenOrt ? `<p>${kundenOrt}</p>` : ""}
            ${kundenEmail ? `<p>E-Mail: ${kundenEmail}</p>` : ""}
            ${kundenTelefon ? `<p>Telefon: ${kundenTelefon}</p>` : ""}
          </div>
        </div>

        <div class="section">
          <div class="section-title">Leistungsübersicht</div>
          <table>
            <thead>
              <tr>
                <th>Leistung</th>
                <th>Datum</th>
                <th>Betrag</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${rechnung.leistung}</td>
                <td>${rechnung.datum}</td>
                <td>${euro(rechnung.preis)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="summary-wrap">
          <div class="summary-box">
            <p><strong>Bisher gezahlt:</strong> ${euro(rechnung.zahlungsbetrag)}</p>
            <p><strong>Noch offen:</strong> ${euro(offen)}</p>
            <p class="gesamt">Gesamt: ${euro(rechnung.preis)}</p>
          </div>
        </div>

        ${rechnung.notiz ? `
          <div class="section">
            <div class="section-title">Notiz</div>
            <div class="box">
              <p>${rechnung.notiz}</p>
            </div>
          </div>
        ` : ""}

        <div class="section">
          <div class="section-title">Zahlungshinweis</div>
          <div class="box">
            <p>Der Rechnungsbetrag ist sofort fällig, spätestens innerhalb von 7 Werktagen nach Rechnungsdatum.</p>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Bankverbindung</div>
          <div class="box">
            <p><strong>Kontoinhaber:</strong> Ramona Horsten</p>
            <p><strong>IBAN:</strong> DE83 3104 0015 0191 7939 00</p>
            <p><strong>BIC:</strong> COBADEFFXXX</p>
            <p><strong>Bank:</strong> Commerzbank</p>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Rechtlicher Hinweis</div>
          <div class="box">
            <p>Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.</p>
          </div>
        </div>

        <div class="footer">
          M&amp;M Glass-/ &amp; Gebäudereinigung · Ramona Horsten · Am Hülserhof 67b · 41065 Mönchengladbach 
        </div>
      </div>
    </body>
  </html>
`)
    popup.document.close()
    popup.focus()
  }

  function togglePasswortSichtbar(id) {
    setSichtbarePw((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  function passwortAendern(id) {
    if (!neuesPasswort.trim()) return alert("Bitte ein neues Passwort eingeben.")

    const neue = accounts.map((a) =>
      a.id === id ? { ...a, passwort: neuesPasswort.trim() } : a
    )
    
    setAccounts(neue)
    setNeuesPasswort("")
    setEditPwId(null)
    alert("Passwort wurde geändert.")
  }

  function passwortZuruecksetzen(id) {
    const pw = "Start123"
    const neue = accounts.map((a) => (a.id === id ? { ...a, passwort: pw } : a))
    
    setAccounts(neue)
    alert(`Passwort wurde auf "${pw}" zurückgesetzt.`)
  }

  function benutzerAnlegen() {
    if (!neuerBenutzerName.trim() || !neuesBenutzerPasswort.trim()) {
      return alert("Bitte Namen und Passwort eingeben.")
    }

    const exists = accounts.some(
      (a) => a.name.toLowerCase() === neuerBenutzerName.trim().toLowerCase()
    )
    if (exists) return alert("Dieser Benutzername existiert bereits.")

    setAccounts((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: neuerBenutzerName.trim(),
        passwort: neuesBenutzerPasswort.trim(),
        rolle: neueBenutzerRolle,
      },
    ])

    setNeuerBenutzerName("")
    setNeuesBenutzerPasswort("")
    setNeueBenutzerRolle("admin")
    alert("Benutzer wurde erstellt.")
  }

  function benutzerLoeschen(id) {
    const account = accounts.find((a) => a.id === id)
    if (!account) return alert("Benutzer nicht gefunden.")
    if (account.rolle === "superadmin" && user?.rolle !== "superadmin") {
      return alert("Nur ein Superadmin darf einen Superadmin löschen.")
    }
    if (user?.id === id) return alert("Du kannst dich nicht selbst löschen.")
    if (!window.confirm(`Benutzer "${account.name}" wirklich löschen?`)) return
    setAccounts((prev) => prev.filter((a) => a.id !== id))
    alert(`Benutzer "${account.name}" wurde gelöscht.`)
  }

  return (
    <div style={styles.app}>
      <div style={styles.topbar}>
        {istEingeloggt && (
          <button onClick={() => setMenuOffen(!menuOffen)} style={styles.menuButton}>
            ☰ Register
          </button>
        )}

        <div style={styles.topbarTitle}>M&M Rechnungs-Tool</div>

        <div style={styles.loginArea}>
          {!user || !profil ? (
            <>
              <input
                placeholder="E-Mail"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                style={styles.loginInput}
              />
              <input
                placeholder="Passwort"
                type="password"
                value={loginPasswort}
                onChange={(e) => setLoginPasswort(e.target.value)}
                style={styles.loginInput}
              />
               <button
               style={styles.primaryButtonTop}
               onClick={() => {
                console.log("LOGIN CLICKED")
    login()
  }}
>
  Login
</button>
            </>
          ) : (
            <>
              <span style={styles.loginInfo}>
               Eingeloggt als: {profil?.name || user?.email || "Unbekannt"} ({profil?.rolle || "?"})
              </span>
              <button style={styles.secondaryButtonTop} onClick={logout}>
                Logout
              </button>
            </>
          )}
        </div>
      </div>

      {menuOffen && user && (
        <div style={styles.sidebar}>
          <button style={navButton(aktiveSeite === "start")} onClick={() => go("start")}>
            Startseite
          </button>

          {darfKundenSehen && (
            <button style={navButton(aktiveSeite === "kunden")} onClick={() => go("kunden")}>
              Kundendaten-Pflege
            </button>
          )}

          {darfRechnungenErstellen && (
            <button style={navButton(aktiveSeite === "erstellen")} onClick={() => go("erstellen")}>
              Rechnungen erstellen
            </button>
          )}

          {darfRechnungenEinsehen && (
            <button
              style={navButton(aktiveSeite === "rechnungen")}
              onClick={() => go("rechnungen")}
            >
              Rechnungen einsehen
            </button>
          )}

          {darfRechnungenStornieren && (
            <button style={navButton(aktiveSeite === "storno")} onClick={() => go("storno")}>
              Rechnungen stornieren
            </button>
          )}

          {darfEinnahmenSehen && (
            <button style={navButton(aktiveSeite === "einnahmen")} onClick={() => go("einnahmen")}>
              Einnahmen
            </button>
          )}

          {istAdmin && (
  <button style={navButton(aktiveSeite === "verlauf")} onClick={() => go("verlauf")}>
    Verlauf
  </button>
)}

          {istSuperadmin && (
            <button style={navButton(aktiveSeite === "benutzer")} onClick={() => go("benutzer")}>
              Benutzerverwaltung
            </button>
          )}
        </div>
      )}

      <div style={styles.wrapper}>
        {aktiveSeite === "start" && (
          <>
            <div style={styles.headerCard}>
              <h1 style={styles.title}>Willkommen in deinem übersichtlichen Rechnungsbereich</h1>
              <p style={styles.subtitle}>
                Hier findest du alles an einem Ort: Kunden, Rechnungen, Zahlungen und Einnahmen.
                Alles ist bewusst einfach aufgebaut, damit du schnell und entspannt arbeiten kannst.
              </p>
            </div>

            <div style={styles.infoGrid}>
              <div style={styles.infoCard}>
                <p style={styles.infoLabel}>Gespeicherte Kunden</p>
                <strong style={styles.infoValue}>{kundenAnzahl}</strong>
              </div>
              <div style={styles.infoCard}>
                <p style={styles.infoLabel}>Offene Rechnungen</p>
                <strong style={styles.infoValue}>{offeneRechnungenAnzahl}</strong>
              </div>
              <div style={styles.infoCard}>
                <p style={styles.infoLabel}>Bezahlte Rechnungen</p>
                <strong style={styles.infoValue}>{bezahlteRechnungenAnzahl}</strong>
              </div>
            </div>

            {!istEingeloggt && (
              <div style={styles.card}>
                <h2 style={styles.sectionHeading}>Login</h2>
                <div style={styles.sectionBox}>
                  <p style={styles.listText}>
                    Die Startseite ist für alle sichtbar. Um Kunden, Rechnungen und Einnahmen
                    zu sehen oder zu bearbeiten, bitte oben rechts einloggen.
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {aktiveSeite === "kunden" && darfKundenSehen && (
          <div style={styles.card}>
            <h2 style={styles.sectionHeading}>Kundendaten-Pflege</h2>

            <div style={styles.sectionBox}>
              <h3 style={styles.subHeading}>Neuen Kunden hinzufügen</h3>
              <input
                style={styles.input}
                placeholder="Kundennummer (z. B. 001)"
                value={kundennummer}
                onChange={(e) => setKundennummer(e.target.value)}
              />
              <input
                style={styles.input}
                placeholder="Name oder Firmenname"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <input
                style={styles.input}
                placeholder="Straße und Hausnummer"
                value={strasse}
                onChange={(e) => setStrasse(e.target.value)}
              />
              <input
                style={styles.input}
                placeholder="PLZ und Ort"
                value={ort}
                onChange={(e) => setOrt(e.target.value)}
              />
              <input
                style={styles.input}
                placeholder="E-Mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                style={styles.input}
                placeholder="Telefon"
                value={telefon}
                onChange={(e) => setTelefon(e.target.value)}
              />
              <button style={styles.primaryButton} onClick={kundeSpeichern}>
                Kunden speichern
              </button>
            </div>

            <div style={styles.sectionBox}>
              <h3 style={styles.subHeading}>Kunden suchen</h3>
              <input
                style={styles.input}
                placeholder="Suche nach Name oder Kundennummer"
                value={kundenSuche}
                onChange={(e) => setKundenSuche(e.target.value)}
              />
            </div>

            <div style={styles.sectionBox}>
              <h3 style={styles.subHeading}>Kunden A–Z</h3>

              {kundenGefiltert.length === 0 ? (
                <p style={styles.listText}>Keine passenden Kunden gefunden.</p>
              ) : (
                <div style={styles.listWrap}>
                  {kundenGefiltert.map((kunde) => (
                    <div key={kunde.id} style={styles.listItem}>
                      <div style={{ width: "100%" }}>
                        {editKundeId === kunde.id ? (
                          <>
                            <input
                              style={styles.input}
                              placeholder="Kundennummer"
                              value={editKunde.kundennummer}
                              onChange={(e) =>
                                setEditKunde({ ...editKunde, kundennummer: e.target.value })
                              }
                            />
                            <input
                              style={styles.input}
                              placeholder="Name"
                              value={editKunde.name}
                              onChange={(e) =>
                                setEditKunde({ ...editKunde, name: e.target.value })
                              }
                            />
                            <input
                              style={styles.input}
                              placeholder="Straße und Hausnummer"
                              value={editKunde.strasse}
                              onChange={(e) =>
                                setEditKunde({ ...editKunde, strasse: e.target.value })
                              }
                            />
                            <input
                              style={styles.input}
                              placeholder="PLZ und Ort"
                              value={editKunde.ort}
                              onChange={(e) =>
                                setEditKunde({ ...editKunde, ort: e.target.value })
                              }
                            />
                            <input
                              style={styles.input}
                              placeholder="E-Mail"
                              value={editKunde.email}
                              onChange={(e) =>
                                setEditKunde({ ...editKunde, email: e.target.value })
                              }
                            />
                            <input
                              style={styles.input}
                              placeholder="Telefon"
                              value={editKunde.telefon}
                              onChange={(e) =>
                                setEditKunde({ ...editKunde, telefon: e.target.value })
                              }
                            />

                            <div style={styles.buttonRow}>
                              <button
                                style={styles.primaryButton}
                                onClick={() => kundeBearbeitetSpeichern(kunde.id)}
                              >
                                Änderungen speichern
                              </button>
                              <button style={styles.secondaryButton} onClick={bearbeitungAbbrechen}>
                                Abbrechen
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <strong style={styles.itemTitle}>
                              {kunde.kundennummer} - {kunde.name}
                            </strong>
                            <p style={styles.listText}>{kunde.strasse}</p>
                            <p style={styles.listText}>{kunde.ort}</p>
                            <p style={styles.listText}>{kunde.email}</p>
                            <p style={styles.listText}>{kunde.telefon}</p>

                            {(kunde.protokoll || []).slice(-2).map((eintrag, index) => (
                              <p key={index} style={styles.listText}>
                                {eintrag.aktion} · {eintrag.user} · {eintrag.zeit}
                              </p>
                            ))}

                            <div style={styles.buttonRow}>
                              <button
                                style={styles.primaryButton}
                                onClick={() => bearbeitungStarten(kunde)}
                              >
                                Bearbeiten
                              </button>

                              {darfKundenLoeschen && (
                                <button
                                  style={styles.deleteButton}
                                  onClick={() => kundeLoeschen(kunde.id)}
                                >
                                  Kunde löschen
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {aktiveSeite === "erstellen" && darfRechnungenErstellen && (
          <div style={styles.card}>
            <h2 style={styles.sectionHeading}>Rechnungen erstellen</h2>

            <div style={styles.sectionBox}>
              <label style={styles.label}>Kunde</label>
              <select
                style={styles.input}
                value={ausgewaehlterKunde}
                onChange={(e) => setAusgewaehlterKunde(e.target.value)}
              >
                <option value="">Kunde auswählen</option>
                {kundenSortiert.map((kunde) => (
                  <option key={kunde.id} value={`${kunde.kundennummer} - ${kunde.name}`}>
                    {kunde.kundennummer} - {kunde.name}
                  </option>
                ))}
              </select>

              <label style={styles.label}>Leistung</label>
              <select
                style={styles.input}
                value={leistungsAuswahl}
                onChange={(e) => setLeistungsAuswahl(e.target.value)}
              >
                <option value="">Leistung auswählen</option>
                {LEISTUNGEN.map((leistung) => (
                  <option key={leistung} value={leistung}>
                    {leistung}
                  </option>
                ))}
              </select>

              {leistungsAuswahl === "Sonstiges" && (
                <input
                  style={styles.input}
                  placeholder="Eigene Leistung eingeben"
                  value={eigeneLeistung}
                  onChange={(e) => setEigeneLeistung(e.target.value)}
                />
              )}

              <label style={styles.label}>Preis in Euro</label>
              <input
                style={styles.input}
                type="number"
                placeholder="z. B. 120"
                value={preis}
                onChange={(e) => setPreis(e.target.value)}
              />

              <label style={styles.label}>Rechnungsdatum</label>
              <input
                style={styles.input}
                type="date"
                value={rechnungsdatum}
                onChange={(e) => setRechnungsdatum(e.target.value)}
              />

              <label style={styles.label}>Notiz (optional)</label>
              <textarea
                style={styles.textarea}
                placeholder="Zusätzliche Infos"
                value={notiz}
                onChange={(e) => setNotiz(e.target.value)}
              />

              <button style={styles.primaryButton} onClick={rechnungSpeichern}>
                Rechnung speichern
              </button>
            </div>
          </div>
        )}

        {aktiveSeite === "rechnungen" && darfRechnungenEinsehen && (
          <div style={styles.card}>
            <h2 style={styles.sectionHeading}>Rechnungen einsehen</h2>

            <div style={styles.sectionBox}>
              <label style={styles.label}>Monat auswählen</label>
              <input
                type="month"
                value={rechnungenMonatFilter}
                onChange={(e) => setRechnungenMonatFilter(e.target.value)}
                style={styles.input}
              />
            </div>

            <div style={styles.sectionBox}>
              <label style={styles.label}>Rechnung suchen</label>
              <input
                style={styles.input}
                placeholder="Name, Kundennummer oder Rechnungsnummer"
                value={rechnungsSuche}
                onChange={(e) => setRechnungsSuche(e.target.value)}
              />
            </div>

            {rechnungenGefiltert.length === 0 ? (
              <p style={styles.listText}>Für den ausgewählten Monat sind keine Rechnungen vorhanden.</p>
            ) : (
              <div style={styles.listWrap}>
                {rechnungenGefiltert.map((rechnung) => (
                  <div key={rechnung.id} style={styles.listItem}>
                    <div style={{ width: "100%" }}>
                      <strong style={styles.itemTitle}>{rechnung.nummer}</strong>
                      <p style={styles.listText}>
                        Kunde: {rechnung.kundennummer ? `${rechnung.kundennummer} - ` : ""}
                        {rechnung.kunde}
                      </p>
                      <p style={styles.listText}>Leistung: {rechnung.leistung}</p>
                      <p style={styles.listText}>Preis: {euro(rechnung.preis)}</p>

                      {rechnung.status !== "gezahlt" && (
                        <p style={styles.listText}>
                          Noch offen:{" "}
                          {euro(Number(rechnung.preis) - Number(rechnung.zahlungsbetrag || 0))}
                        </p>
                      )}

                      <p style={styles.listText}>Rechnungsdatum: {rechnung.datum}</p>
                      {rechnung.notiz && <p style={styles.listText}>Notiz: {rechnung.notiz}</p>}
                      {rechnung.zahlungsdatum && (
                        <p style={styles.listText}>Zahlungsdatum: {rechnung.zahlungsdatum}</p>
                      )}
                      {rechnung.zahlungsbetrag > 0 && (
                        <p style={styles.listText}>
                          Zahlungsbetrag: {euro(rechnung.zahlungsbetrag)}
                        </p>
                      )}
                      {rechnung.zahlungsnotiz && (
                        <p style={styles.listText}>Zahlungsnotiz: {rechnung.zahlungsnotiz}</p>
                      )}

                      {(rechnung.protokoll || []).slice(-3).map((eintrag, index) => (
                        <p key={index} style={styles.listText}>
                          {eintrag.aktion} · {eintrag.user} · {eintrag.zeit}
                          {eintrag.betrag ? ` · ${euro(eintrag.betrag)}` : ""}
                        </p>
                      ))}

                      <p style={styles.status}>
                        Status:{" "}
                        <span
                          style={{
                            padding: "6px 12px",
                            borderRadius: "12px",
                            fontWeight: "bold",
                            background:
                              rechnung.status === "offen"
                                ? "#fee2e2"
                                : rechnung.status === "teilweise bezahlt"
                                ? "#fce7f3"
                                : rechnung.status === "gezahlt"
                                ? "#dcfce7"
                                : "#e5e7eb",
                            color:
                              rechnung.status === "offen"
                                ? "#ef4444"
                                : rechnung.status === "teilweise bezahlt"
                                ? "#ec4899"
                                : rechnung.status === "gezahlt"
                                ? "#22c55e"
                                : "#6b7280",
                          }}
                        >
                          {rechnung.status === "teilweise bezahlt"
                            ? `${rechnung.status} – ${euro(rechnung.zahlungsbetrag)} gezahlt`
                            : rechnung.status}
                        </span>
                      </p>

                      <div style={styles.buttonRow}>
                        {darfZahlungenErfassen &&
                          (rechnung.status === "offen" ||
                            rechnung.status === "teilweise bezahlt") && (
                            <button
                              style={styles.primaryButton}
                              onClick={() => zahlungErfassenStarten(rechnung)}
                            >
                              Zahlung erfassen
                            </button>
                          )}

                        <button
                          style={styles.secondaryButton}
                          onClick={() => rechnungDrucken(rechnung)}
                        >
                          Rechnung öffnen
                        </button>

                        {istAdmin && (
                          <button
                            style={styles.deleteButton}
                            onClick={() => rechnungLoeschen(rechnung.id)}
                          >
                            Rechnung löschen
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {aktiveSeite === "storno" && darfRechnungenStornieren && (
          <div style={styles.card}>
            <h2 style={styles.sectionHeading}>Rechnungen stornieren</h2>

            {rechnungenSortiert.filter((r) => r.status !== "storniert").length === 0 ? (
              <p style={styles.listText}>Keine aktiven oder offenen Rechnungen zum Stornieren vorhanden.</p>
            ) : (
              <div style={styles.listWrap}>
                {rechnungenSortiert
                  .filter((r) => r.status !== "storniert")
                  .map((rechnung) => (
                    <div key={rechnung.id} style={styles.listItem}>
                      <div>
                        <strong style={styles.itemTitle}>{rechnung.nummer}</strong>
                        <p style={styles.listText}>
                          Kunde: {rechnung.kundennummer ? `${rechnung.kundennummer} - ` : ""}
                          {rechnung.kunde}
                        </p>
                        <p style={styles.listText}>Leistung: {rechnung.leistung}</p>
                        <p style={styles.listText}>Preis: {euro(rechnung.preis)}</p>
                        <p style={styles.listText}>Datum: {rechnung.datum}</p>
                        <p style={styles.listText}>Status: {rechnung.status}</p>
                      </div>

                      <button
                        style={styles.deleteButton}
                        onClick={() => rechnungStornieren(rechnung.id)}
                      >
                        Rechnung stornieren
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {aktiveSeite === "einnahmen" && darfEinnahmenSehen && (
          <div style={styles.card}>
            <h2 style={styles.sectionHeading}>Einnahmen</h2>

            <div style={styles.sectionBox}>
              <label style={styles.label}>Monat auswählen</label>
              <input
                type="month"
                value={einnahmenMonatFilter}
                onChange={(e) => setEinnahmenMonatFilter(e.target.value)}
                style={styles.input}
              />
              <div style={styles.summeBox}>{euro(gesamtEinnahmen)}</div>
            </div>

            <div style={styles.sectionBox}>
              <h3 style={styles.subHeading}>Gezahlte Rechnungen im ausgewählten Monat</h3>

              {einnahmenImMonat.length === 0 ? (
                <p style={styles.listText}>Für diesen Monat wurden noch keine Zahlungen erfasst.</p>
              ) : (
                <div style={styles.listWrap}>
                  {einnahmenImMonat.map((rechnung) => (
                    <div key={rechnung.id} style={styles.listItem}>
                      <div>
                        <strong style={styles.itemTitle}>{rechnung.nummer}</strong>
                        <p style={styles.listText}>
                          Kunde: {rechnung.kundennummer ? `${rechnung.kundennummer} - ` : ""}
                          {rechnung.kunde}
                        </p>
                        <p style={styles.listText}>Leistung: {rechnung.leistung}</p>
                        <p style={styles.listText}>Bezahlt: {euro(rechnung.zahlungsbetrag)}</p>
                        {Number(rechnung.zahlungsbetrag) < Number(rechnung.preis) && (
                          <p style={styles.listText}>
                            Noch offen:{" "}
                            {euro(Number(rechnung.preis) - Number(rechnung.zahlungsbetrag))}
                          </p>
                        )}
                        <p style={styles.listText}>Zahlungsdatum: {rechnung.zahlungsdatum}</p>
                        {rechnung.zahlungsnotiz && (
                          <p style={styles.listText}>Notiz: {rechnung.zahlungsnotiz}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
    
    {aktiveSeite === "verlauf" && (istAdmin || istMitarbeiter) && (
  <div style={styles.card}>
    <h2 style={styles.sectionHeading}>Verlauf</h2>

    <div style={styles.sectionBox}>
      <p style={styles.listText}>
        Hier siehst du, wer was wann gemacht hat.
      </p>

      {verlaufEintraege.length === 0 ? (
        <p style={styles.listText}>Noch keine Einträge vorhanden.</p>
      ) : (
        <div style={styles.listWrap}>
          {verlaufEintraege.map((eintrag) => (
            <div key={eintrag.id} style={styles.listItem}>
              <div style={{ width: "100%" }}>
                <strong style={styles.itemTitle}>
                  [{eintrag.typ}] {eintrag.titel}
                </strong>
                <p style={styles.listText}>Aktion: {eintrag.aktion}</p>
                <p style={styles.listText}>Von: {eintrag.user_name}</p>
                <p style={styles.listText}>Zeit: {eintrag.zeit}</p>
                {eintrag.extra && (
                  <p style={styles.listText}>Extra: {eintrag.extra}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
)}

        {aktiveSeite === "benutzer" && istSuperadmin && (
          <div style={styles.card}>
            <h2 style={styles.sectionHeading}>Benutzerverwaltung</h2>

            <div style={styles.sectionBox}>
              <h3 style={styles.subHeading}>Neuen Benutzer anlegen</h3>

              <input
                style={styles.input}
                placeholder="Benutzername"
                value={neuerBenutzerName}
                onChange={(e) => setNeuerBenutzerName(e.target.value)}
              />
              <input
                style={styles.input}
                placeholder="Startpasswort"
                value={neuesBenutzerPasswort}
                onChange={(e) => setNeuesBenutzerPasswort(e.target.value)}
              />
              <select
                style={styles.input}
                value={neueBenutzerRolle}
                onChange={(e) => setNeueBenutzerRolle(e.target.value)}
              >
                <option value="admin">Admin</option>
                <option value="superadmin">Superadmin</option>
                <option value="mitarbeiter">Mitarbeiter</option>
              </select>

              <button style={styles.primaryButton} onClick={benutzerAnlegen}>
                Benutzer erstellen
              </button>
            </div>

            <div style={styles.sectionBox}>
              <p style={styles.listText}>
                Hier kannst du Accounts sehen, Passwörter anzeigen, ändern, zurücksetzen und Benutzer löschen.
              </p>

              <div style={styles.listWrap}>
                {accounts.map((account) => (
                  <div key={account.id} style={styles.listItem}>
                    <div style={{ width: "100%" }}>
                      <strong style={styles.itemTitle}>{account.name}</strong>
                      <p style={styles.listText}>Rolle: {account.rolle}</p>
                      <p style={styles.listText}>
                        Passwort:{" "}
                        <strong>{sichtbarePw[account.id] ? account.passwort : "••••••••"}</strong>
                      </p>

                      <div style={styles.buttonRow}>
                        <button
                          style={styles.secondaryButton}
                          onClick={() => togglePasswortSichtbar(account.id)}
                        >
                          {sichtbarePw[account.id] ? "Verbergen" : "Anzeigen"}
                        </button>
                        <button
                          style={styles.secondaryButton}
                          onClick={() => passwortZuruecksetzen(account.id)}
                        >
                          Zurücksetzen
                        </button>
                        <button
                          style={styles.primaryButton}
                          onClick={() => {
                            setEditPwId(account.id)
                            setNeuesPasswort(account.passwort)
                          }}
                        >
                          Ändern
                        </button>
                        <button
                          style={styles.deleteButton}
                          onClick={() => benutzerLoeschen(account.id)}
                        >
                          Löschen
                        </button>
                      </div>

                      {editPwId === account.id && (
                        <>
                          <input
                            style={styles.input}
                            placeholder="Neues Passwort eingeben"
                            value={neuesPasswort}
                            onChange={(e) => setNeuesPasswort(e.target.value)}
                          />
                          <div style={styles.buttonRow}>
                            <button
                              style={styles.primaryButton}
                              onClick={() => passwortAendern(account.id)}
                            >
                              Passwort speichern
                            </button>
                            <button
                              style={styles.secondaryButton}
                              onClick={() => {
                                setEditPwId(null)
                                setNeuesPasswort("")
                              }}
                            >
                              Abbrechen
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!user && aktiveSeite !== "start" && (
          <div style={{ padding: 40, textAlign: "center" }}>
            <h2>🔒 Bitte logge dich ein</h2>
            <p>Du musst eingeloggt sein, um diesen Bereich zu sehen.</p>
          </div>
        )}
      </div>

      {zahlungModalOffen && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <h2 style={{ marginTop: 0, color: PINK_DARK }}>Zahlung erfassen</h2>
            <p style={styles.modalText}>
              Trage hier kurz ein, wann die Zahlung eingegangen ist und welcher Betrag bezahlt wurde.
            </p>

            <label style={styles.label}>Datum des Zahlungseingangs</label>
            <input
              type="date"
              value={zahlungDatum}
              onChange={(e) => setZahlungDatum(e.target.value)}
              style={styles.input}
            />

            <label style={styles.label}>Zahlungsbetrag in Euro</label>
            <input
              type="number"
              value={zahlungBetrag}
              onChange={(e) => setZahlungBetrag(e.target.value)}
              style={styles.input}
              placeholder="z. B. 120"
            />

            <label style={styles.label}>Notiz zur Zahlung (optional)</label>
            <textarea
              value={zahlungNotiz}
              onChange={(e) => setZahlungNotiz(e.target.value)}
              style={styles.textarea}
              placeholder="z. B. bar bezahlt oder per Überweisung"
            />

            <div style={styles.buttonRow}>
              <button style={styles.secondaryButton} onClick={zahlungErfassenSchliessen}>
                Abbrechen
              </button>
              <button style={styles.primaryButton} onClick={zahlungSpeichern}>
                Speichern
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const styles = {
  app: {
    minHeight: "100vh",
    backgroundColor: PINK_BG,
    color: "#374151",
    fontFamily: "Arial, sans-serif",
  },
  topbar: {
    position: "sticky",
    top: 0,
    zIndex: 20,
    display: "flex",
    alignItems: "center",
    gap: 16,
    padding: "16px 20px",
    backgroundColor: "#111111",
    borderBottom: `1px solid ${PINK_BORDER}`,
  },
  topbarTitle: { color: PINK_MAIN, fontWeight: "bold", fontSize: 18 },
  loginArea: {
    marginLeft: "auto",
    display: "flex",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  loginInput: {
    width: 150,
    padding: "10px 12px",
    borderRadius: 10,
    border: `1px solid ${PINK_BORDER}`,
    backgroundColor: "#ffffff",
    color: "#1f2937",
    boxSizing: "border-box",
  },
  loginInfo: { color: "#ffffff", fontWeight: "bold" },
  primaryButtonTop: {
    backgroundColor: PINK_DARK,
    color: "white",
    border: "none",
    borderRadius: 10,
    padding: "10px 14px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  secondaryButtonTop: {
    backgroundColor: "#fbcfe8",
    color: "#1f2937",
    border: "none",
    borderRadius: 10,
    padding: "10px 14px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  menuButton: {
    backgroundColor: "#ffffff",
    color: PINK_DARK,
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 10,
    padding: "10px 14px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  sidebar: {
    position: "fixed",
    top: 66,
    left: 20,
    width: 260,
    display: "flex",
    flexDirection: "column",
    gap: 10,
    backgroundColor: "#ffffff",
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 14,
    padding: 14,
    boxShadow: "0 12px 30px rgba(0,0,0,0.12)",
    zIndex: 30,
  },
  wrapper: { maxWidth: 1100, margin: "0 auto", padding: "30px 20px 60px" },
  headerCard: {
    backgroundColor: "#ffffff",
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 18,
    padding: 24,
    marginBottom: 20,
    boxShadow: "0 0 18px rgba(236, 72, 153, 0.08)",
  },
  title: {
    marginTop: 0,
    marginBottom: 14,
    color: PINK_DARK,
    lineHeight: 1.35,
    fontSize: 34,
    textAlign: "center",
  },
  subtitle: {
    color: "#4b5563",
    marginBottom: 0,
    lineHeight: 1.6,
    textAlign: "center",
  },
  infoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 16,
    marginBottom: 20,
  },
  infoCard: {
    backgroundColor: "#ffffff",
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 18,
    padding: 22,
    boxShadow: "0 0 18px rgba(236, 72, 153, 0.05)",
    textAlign: "center",
  },
  infoLabel: { margin: "0 0 10px 0", color: PINK_SOFT, fontSize: 14 },
  infoValue: { fontSize: 32, color: PINK_MAIN },
  card: {
    backgroundColor: "#ffffff",
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 18,
    padding: 24,
    boxShadow: "0 0 18px rgba(236, 72, 153, 0.05)",
    marginBottom: 20,
  },
  sectionHeading: { color: PINK_DARK, textAlign: "center", marginTop: 0 },
  subHeading: { color: PINK_DARK, marginTop: 0, textAlign: "center" },
  anleitungsBox: {
    backgroundColor: PINK_CARD,
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 14,
    padding: 18,
    lineHeight: 1.8,
  },
  sectionBox: {
    backgroundColor: PINK_BG,
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 14,
    padding: 18,
    marginTop: 18,
  },
  input: {
    width: "100%",
    padding: 12,
    marginTop: 10,
    borderRadius: 10,
    border: `1px solid ${PINK_BORDER}`,
    backgroundColor: "#ffffff",
    color: "#1f2937",
    boxSizing: "border-box",
    minHeight: 48,
    fontSize: 16,
  },
  textarea: {
    width: "100%",
    minHeight: 100,
    padding: 12,
    marginTop: 10,
    borderRadius: 10,
    border: `1px solid ${PINK_BORDER}`,
    backgroundColor: "#ffffff",
    color: "#1f2937",
    boxSizing: "border-box",
    resize: "vertical",
  },
  label: { display: "block", marginTop: 12, color: PINK_DARK, fontWeight: "bold" },
  primaryButton: {
    marginTop: 16,
    backgroundColor: PINK_DARK,
    color: "white",
    border: "none",
    borderRadius: 10,
    padding: "12px 16px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  secondaryButton: {
    marginTop: 16,
    backgroundColor: "#e9d5ff",
    color: "#1f2937",
    border: "none",
    borderRadius: 10,
    padding: "12px 16px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  deleteButton: {
    marginTop: 16,
    backgroundColor: "#ef4444",
    color: "white",
    border: "none",
    borderRadius: 10,
    padding: "12px 16px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  listWrap: { display: "flex", flexDirection: "column", gap: 14, marginTop: 12 },
  listItem: {
    display: "flex",
    justifyContent: "space-between",
    gap: 18,
    alignItems: "flex-start",
    backgroundColor: PINK_BG,
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 14,
    padding: 16,
  },
  itemTitle: { color: PINK_DARK },
  listText: { margin: "6px 0", color: "#4b5563" },
  status: { fontWeight: "bold", marginTop: 12, color: "#1f2937" },
  buttonRow: { display: "flex", gap: 12, flexWrap: "wrap", marginTop: 10 },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(0,0,0,0.55)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    zIndex: 100,
  },
  modalCard: {
    width: "100%",
    maxWidth: 520,
    backgroundColor: "#ffffff",
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 18,
    padding: 24,
    boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
  },
  modalText: { color: "#4b5563", lineHeight: 1.6 },
  summeBox: {
    fontSize: 28,
    fontWeight: "bold",
    color: PINK_DARK,
    backgroundColor: "#ffffff",
    border: `1px solid ${PINK_BORDER}`,
    borderRadius: 16,
    padding: 18,
    textAlign: "center",
    marginTop: 16,
  },
}