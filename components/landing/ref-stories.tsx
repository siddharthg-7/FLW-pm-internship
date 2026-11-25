"use client"

import Image from "next/image"
import { useLanguage } from "@/hooks/use-language"
import { getLandingCopy } from "@/lib/landing-i18n"

export function RefStories() {
  const { language } = useLanguage()
  const copy = getLandingCopy(language)

  const stories = [
    {
      name: "Ramesh Shinde",
      role: "Mechanical Diploma, Aurangabad",
      title: "Hands-on Automotive Tooling",
      quote: "Joining the automotive assembly line at Tata Motors gave me the shopfloor confidence no textbook could ever teach.",
      src: "/images/candidates/candidate-1.jpg",
      flip: false,
    },
    {
      name: "Priya Sharma",
      role: "B.Com Graduate, Bilaspur",
      title: "Commercial Banking Operations",
      quote: "Working in retail banking operations opened a permanent pathway into commercial finance for a non-metro student like me.",
      src: "/images/candidates/candidate-2.jpg",
      flip: true,
    },
    {
      name: "Ankit Yadav",
      role: "BCA Graduate, Gorakhpur",
      title: "Enterprise Systems Support",
      quote: "The eligibility check dispelled my anxiety about premier college bias. I was matched directly to enterprise IT operations in Noida.",
      src: "/images/candidates/candidate-3.jpg",
      flip: false,
    },
    {
      name: "Kavita Patel",
      role: "B.Sc Chemistry, Vadodara",
      title: "Industrial Quality Control",
      quote: "12 months of structured QA/QC laboratory experience with direct monthly DBT stipend straight into my bank account.",
      src: "/images/candidates/candidate-4.jpg",
      flip: true,
    },
    {
      name: "Suresh Gounder",
      role: "ITI Machinist, Coimbatore",
      title: "Precision CNC Engineering",
      quote: "Hands-on precision tooling on world-class CNC machinery. The ₹6,000 incidentals grant helped me relocate smoothly.",
      src: "/images/candidates/candidate-5.jpg",
      flip: false,
    },
    {
      name: "Deepa Roy",
      role: "B.A. Economics, Siliguri",
      title: "Supply-Chain Logistics",
      quote: "Managing supply-chain documentation with a leading national logistics PSU. The PM scheme made industry accessible to Tier-3 youth.",
      src: "/images/candidates/candidate-6.jpg",
      flip: true,
    },
  ]

  return (
    <section className="section stories" id="stories">
      <div className="wrap">
        <div className="section__head reveal">
          <span className="eyebrow">{copy.stories.eyebrow}</span>
          <h2>{copy.stories.title}</h2>
          <p>{copy.stories.subtitle}</p>
        </div>

        <div className="stories__grid">
          {stories.map((story, idx) => (
            <div key={idx} className={`story ${story.flip ? "story--flip" : ""} reveal`}>
              <div className="story__photo">
                <Image
                  src={story.src}
                  alt={story.name}
                  width={380}
                  height={250}
                  className="w-full h-full object-cover"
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
