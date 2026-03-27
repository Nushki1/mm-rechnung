import { useState } from "react"

function KundenFormular() {
  const [name, setName] = useState("")
  const [strasse, setStrasse] = useState("")
  const [ort, setOrt] = useState("")
  const [email, setEmail] = useState("")
  const [telefon, setTelefon] = useState("")
  const [kunden, setKunden] = useState([])

  function kundeSpeichern() {
    if (name.trim() === "") {
      alert("Bitte einen Namen eingeben")
      return
    }

    const neuerKunde = {
      name: name,
      strasse: strasse,
      ort: ort,
      email: email,
      telefon: telefon,
    }

    const neueListe = [...kunden, neuerKunde]
    setKunden(neueListe)

    setName("")
    setStrasse("")
    setOrt("")
    setEmail("")
    setTelefon("")
  }

  return (
    <div style={{ marginTop: "30px" }}>
      <h2>Kunden anlegen</h2>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          maxWidth: "500px",
          marginBottom: "30px",
        }}
      >
        <input
          type="text"
          placeholder="Name oder Firmenname"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <input
          type="text"
          placeholder="Straße und Hausnummer"
          value={strasse}
          onChange={(e) => setStrasse(e.target.value)}
        />

        <input
          type="text"
          placeholder="PLZ und Ort"
          value={ort}
          onChange={(e) => setOrt(e.target.value)}
        />

        <input
          type="email"
          placeholder="E-Mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="text"
          placeholder="Telefonnummer"
          value={telefon}
          onChange={(e) => setTelefon(e.target.value)}
        />

        <button onClick={kundeSpeichern}>
          Kunde speichern
        </button>
      </div>

      <h3>Gespeicherte Kunden</h3>

      {kunden.length === 0 ? (
        <p>Noch keine Kunden gespeichert.</p>
      ) : (
        <ul>
          {kunden.map((kunde, index) => (
            <li key={index}>
              {kunde.name} - {kunde.strasse} - {kunde.ort} - {kunde.email} - {kunde.telefon}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default KundenFormular