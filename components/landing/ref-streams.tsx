"use client"

import Image from "next/image"

export function RefStreams() {
  const pillars = [
    {
      title: "Polytechnic & ITI Cadre",
      desc: "Hands-on shopfloor engineering, precision tooling, automotive assembly, and industrial automation with India's manufacturing leaders like Tata Motors and Maruti Suzuki.",
      src: "/images/pillars/pillar-polytechnic.jpg",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      ),
    },
    {
      title: "Commerce & Arts Graduates",
      desc: "Real-world corporate operations in retail banking, branch management, supply-chain logistics, and public sector administrative CSR programs across SBI, HDFC, and PSUs.",
      src: "/images/pillars/pillar-commerce.jpg",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="14" x="2" y="7" rx="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
    },
    {
      title: "Technical & BCA Streams",
      desc: "Digital infrastructure maintenance, database operations, cloud telemetry, and enterprise software support across corporate technology and telecommunications hubs.",
      src: "/images/pillars/pillar-technical.jpg",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="16" x="2" y="4" rx="2" />
          <path d="m10 10-2 2 2 2m4-4 2 2-2 2" />
        </svg>
      ),
    },
  ]

  return (
    <section className="section care" id="streams">
      <div className="wrap">
        <div className="section__head reveal">
          <span className="eyebrow">Statutory Scheme Pillars</span>
          <h2>Direct Pathways Tailored for Your Qualification</h2>
          <p>
            Exclusively reserved for Polytechnic diplomas, ITI certificates, and non-premier degrees.
            Graduates from IIT, IIM, and full-time enrolled students are strictly excluded to safeguard all 1.25 Crore opportunities for you.
          </p>
        </div>

        <div className="care__grid">
          {pillars.map((pillar, idx) => (
            <article key={idx} className="scard reveal">
              <div className="scard__ico">
                {pillar.icon}
              </div>
              <h3>{pillar.title}</h3>
              <p>{pillar.desc}</p>
              <div className="scard__img">
                <Image
                  src={pillar.src}
                  alt={pillar.title}
                  width={380}
                  height={220}
                  className="w-full h-full object-cover"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
