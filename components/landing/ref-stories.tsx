"use client"

export function RefStories() {
  const stories = [
    {
      name: "Ramesh Shinde",
      role: "Mechanical Diploma, Aurangabad",
      title: "Hands-on Automotive Tooling",
      quote: "Joining the automotive assembly line at Tata Motors gave me the shopfloor confidence no textbook could ever teach.",
      visual: "field-3",
      flip: false,
    },
    {
      name: "Priya Sharma",
      role: "B.Com Graduate, Bilaspur",
      title: "Commercial Banking Operations",
      quote: "Working in retail banking operations opened a permanent pathway into commercial finance for a non-metro student like me.",
      visual: "field-1",
      flip: true,
    },
    {
      name: "Ankit Yadav",
      role: "BCA Graduate, Gorakhpur",
      title: "Enterprise Systems Support",
      quote: "The eligibility check dispelled my anxiety about premier college bias. I was matched directly to enterprise IT operations in Noida.",
      visual: "field-2",
      flip: false,
    },
    {
      name: "Kavita Patel",
      role: "B.Sc Chemistry, Vadodara",
      title: "Industrial Quality Control",
      quote: "12 months of structured QA/QC laboratory experience with direct monthly DBT stipend straight into my bank account.",
      visual: "field-3",
      flip: true,
    },
    {
      name: "Suresh Gounder",
      role: "ITI Machinist, Coimbatore",
      title: "Precision CNC Engineering",
      quote: "Hands-on precision tooling on world-class CNC machinery. The ₹6,000 incidentals grant helped me relocate smoothly.",
      visual: "field-1",
      flip: false,
    },
    {
      name: "Deepa Roy",
      role: "B.A. Economics, Siliguri",
      title: "Supply-Chain Logistics",
      quote: "Managing supply-chain documentation with a leading national logistics PSU. The PM scheme made industry accessible to Tier-3 youth.",
      visual: "field-2",
      flip: true,
    },
  ]

  return (
    <section className="section stories" id="stories">
      <div className="wrap">
        <div className="section__head">
          <span className="eyebrow">Candidate Aspirations</span>
          <h2>Transforming Ambition into Industry Stature</h2>
          <p>
            Real stories from Polytechnic diploma holders, commerce graduates, and vocational candidates across India.
          </p>
        </div>

        <div className="stories__grid">
          {stories.map((story, idx) => (
            <div key={idx} className={`story ${story.flip ? "story--flip" : ""}`}>
              <div className="story__photo">
                <div
                  role="img"
                  data-visual={story.visual}
                  aria-label={story.name}
                  className="procedural-visual"
                />
                <div className="story__tag">
                  <b>{story.name}</b>
                  <span>{story.role}</span>
                </div>
              </div>
              <div className="story__quote">
                <h5>{story.title}</h5>
                <p>&ldquo;{story.quote}&rdquo;</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
