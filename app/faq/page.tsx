"use client"

import { Header } from "@/components/header"
import { useLanguage } from "@/hooks/use-language"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

export default function FAQPage() {
  const { t } = useLanguage()

  const faqs = [
    {
      question: "Who is eligible for the PM Internship Scheme?",
      answer:
        "The scheme is open to all students currently enrolled in undergraduate or postgraduate programs in recognized institutions across India. Students from all disciplines and years of study are welcome to apply.",
    },
    {
      question: "How does the AI matching system work?",
      answer:
        "Our AI system analyzes your educational background, skills, interests, and location preferences to match you with the most suitable internship opportunities. The algorithm considers factors like company requirements, role compatibility, and career growth potential.",
    },
    {
      question: "Is there any fee for registration or placement?",
      answer:
        "No, the PM Internship Scheme is completely free for students. There are no registration fees, placement charges, or hidden costs. The program is funded by the government to ensure equal access for all students.",
    },
    {
      question: "What kind of support is provided during the internship?",
      answer:
        "We provide comprehensive support including pre-internship training, regular mentorship sessions, skill development workshops, and career counseling. Our support team is available to help with any challenges you face during your internship.",
    },
    {
      question: "Can I apply for multiple internships?",
      answer:
        "Yes, you can apply for multiple internship opportunities that match your profile. However, once you accept an internship offer, you'll be committed to that position for the duration of the program.",
    },
    {
      question: "What is the duration of internships?",
      answer:
        "Internship durations vary depending on the company and role, typically ranging from 2 to 6 months. The duration is clearly mentioned in each internship posting, and you can filter opportunities based on your preferred duration.",
    },
    {
      question: "Are internships available in regional languages?",
      answer:
        "Yes, our platform supports multiple regional languages including Hindi, Telugu, and Bengali. Many of our partner organizations also offer internships where regional language skills are valued and utilized.",
    },
    {
      question: "What happens after completing the internship?",
      answer:
        "Upon successful completion, you'll receive a certificate and performance evaluation. Many of our partner organizations offer pre-placement offers (PPOs) to outstanding interns. We also provide career guidance for your next steps.",
    },
    {
      question: "How can I track my application status?",
      answer:
        "Once you log into your student dashboard, you can track all your applications, view interview schedules, and receive real-time updates on your application status. You'll also receive email notifications for important updates.",
    },
    {
      question: "What if I face issues during my internship?",
      answer:
        "Our support team is available 24/7 to help resolve any issues. You can contact us through the support portal, email, or phone. We also have escalation procedures to ensure your concerns are addressed promptly.",
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">{t.nav.faq}</h1>
            <p className="text-xl text-gray-600">
              Find answers to commonly asked questions about the PM Internship Scheme.
            </p>
          </div>

          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl text-gray-900">Frequently Asked Questions</CardTitle>
              <CardDescription>
                Can&apos;t find what you&apos;re looking for? Contact our support team for personalized assistance.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="space-y-4">
                {faqs.map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`} className="border border-gray-200 rounded-lg px-4">
                    <AccordionTrigger className="text-left font-medium text-gray-900 hover:text-blue-600">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-700 leading-relaxed">{faq.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          <div className="mt-8 text-center">
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="py-6">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">Still have questions?</h3>
                <p className="text-blue-700 mb-4">Our support team is here to help you with any additional queries.</p>
                <div className="flex justify-center gap-4 text-sm">
                  <span className="text-blue-600">📧 support@pminternship.gov.in</span>
                  <span className="text-blue-600">📞 1800-XXX-XXXX</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
