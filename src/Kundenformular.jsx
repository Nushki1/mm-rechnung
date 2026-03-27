import { useEffect, useState } from "react"

function KundenFormular() {
  const [name, setName] = useState("")
  const [strasse, setStrasse] = useState("")
  const [ort, setOrt] = useState("")
  const [email, setEmail] = useState("")
  const [telefon, setTelefon] = useState("")
  const [kunden, setKunden] = useState([])

  // Beim Laden → Kunden aus localStorage holen
  useEffect(() => {
    const gespeicherteKunden = localStorage.getItem("kunden")

    if (gespeicherteKunden) {
      setKunden(JSON.parse(gespeicherteKunden))
    }
  }, [])

  // Jedes Mal wenn sich Kunden ändern → speichern
  useEffect(() => {
    localStorage.setItem("kunden", JSON.stringify(kunden))
  }, [kunden])

  function kundeSpeichern() {
    if (name.trim() === "") {
      alert("Bitte einen Namen eingeben")
      return
    }

    const neuerKunde = {
      id: Date.now(),
      name,
      strasse,
      ort,
      email,
      telefon,
    }

    setKunden([...kunden, neuerKunde])

    setName("")
    setStrasse("")
    setOrt("")
    setEmail("")
    setTelefon("")
  }

  function kundeLoeschen(id) {
    const neueListe = kunden.filter((kunde) => kunde.id !== id)
    setKunden(neueListe)
  }

  return (
    <div style={{ marginTop: "30px" }}>
      <h2>Kunden anlegen</h2>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxWidth: "400px" }}>
        <input
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <input
          placeholder="Straße"
          value={strasse}
          onChange={(e) => setStrasse(e.target.value)}
        />

        <input
          placeholder="Ort"
          value={ort}
          onChange={(e) => setOrt(e.target.value)}
        />

        <input
          placeholder="E-Mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          placeholder="Telefon"
          value={telefon}
          onChange={(e) => setTelefon(e.target.value)}
        />

        <button onClick={kundeSpeichern}>
          Kunde speichern
        </button>
      </div>

      <h3 style={{ marginTop: "20px" }}>Gespeicherte Kunden</h3>

      {kunden.length === 0 ? (
        <p>Keine Kunden vorhanden</p>
      ) : (
        <ul>
          {kunden.map((kunde) => (
            <li key={kunde.id}>
              {kunde.name} - {kunde.ort}
              <button
                onClick={() => kundeLoeschen(kunde.id)}
                style={{ marginLeft: "10px" }}
              >
                löschen
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default KundenFormular