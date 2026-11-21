"use client"

export function RefAssurance() {
  const companies = [
    "Tata Motors",
    "Reliance Industries",
    "Larsen & Toubro",
    "State Bank of India",
    "Mahindra & Mahindra",
    "HDFC Bank",
    "BHEL",
    "NTPC",
    "Maruti Suzuki",
    "Infosys CSR",
    "ITC Limited",
    "ONGC",
  ]
  const track = [...companies, ...companies]

  return (
    <div className="assurance">
      <div className="wrap">
        <p>Participating Corporate CSR Partners & Top 500 Enterprises</p>
      </div>
      <div className="assurance__track">
        {track.map((item, idx) => (
          <span key={idx}>{item}</span>
        ))}
      </div>
    </div>
  )
}
