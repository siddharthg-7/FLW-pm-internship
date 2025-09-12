export interface Internship {
  id: string
  title: string
  organization: string
  location: string
  type: "remote" | "onsite" | "hybrid"
  requiredEducation: string[]
  requiredSkills: string[]
  sector: string
  description: string
  duration: string
  stipend?: string
}

export const internships: Internship[] = [
  {
    id: "1",
    title: "Community Eco-Development Intern",
    organization: "Green Future NGO",
    location: "Karnataka",
    type: "onsite",
    requiredEducation: ["B.Sc. Botany", "B.Sc. Environmental Science", "B.A. Social Work"],
    requiredSkills: ["Research", "Communication", "Field Work"],
    sector: "Rural Development",
    description: "Work on sustainable community development projects in rural Karnataka",
    duration: "6 months",
    stipend: "₹15,000/month",
  },
  {
    id: "2",
    title: "Rural Sustainability Project Assistant",
    organization: "Government of Karnataka",
    location: "Karnataka",
    type: "onsite",
    requiredEducation: ["B.Sc. Botany", "B.Sc. Agriculture", "B.Tech Environmental"],
    requiredSkills: ["Research", "Data Analysis", "Project Management"],
    sector: "Rural Development",
    description: "Support government initiatives for sustainable rural development",
    duration: "12 months",
    stipend: "₹20,000/month",
  },
  {
    id: "3",
    title: "Environmental Awareness Campaign Intern",
    organization: "EcoVision Foundation",
    location: "Remote",
    type: "remote",
    requiredEducation: ["Any Graduate", "B.Sc. Environmental Science"],
    requiredSkills: ["Communication", "Social Media", "Content Creation"],
    sector: "Environment",
    description: "Create and manage environmental awareness campaigns",
    duration: "4 months",
    stipend: "₹12,000/month",
  },
  {
    id: "4",
    title: "Healthcare Data Analyst Intern",
    organization: "MedTech Solutions",
    location: "Bangalore",
    type: "hybrid",
    requiredEducation: ["B.Tech Computer Science", "B.Sc. Statistics", "BCA"],
    requiredSkills: ["Data Analysis", "Python", "Healthcare Knowledge"],
    sector: "Healthcare",
    description: "Analyze healthcare data to improve patient outcomes",
    duration: "6 months",
    stipend: "₹25,000/month",
  },
  {
    id: "5",
    title: "Digital Marketing Intern",
    organization: "StartupHub India",
    location: "Mumbai",
    type: "hybrid",
    requiredEducation: ["BBA", "B.Com", "Any Graduate"],
    requiredSkills: ["Digital Marketing", "Social Media", "Analytics"],
    sector: "Technology",
    description: "Support digital marketing campaigns for tech startups",
    duration: "3 months",
    stipend: "₹18,000/month",
  },
  {
    id: "6",
    title: "Financial Inclusion Research Intern",
    organization: "Microfinance Network",
    location: "Delhi",
    type: "onsite",
    requiredEducation: ["B.Com", "BBA", "B.A. Economics"],
    requiredSkills: ["Research", "Financial Analysis", "Communication"],
    sector: "Finance",
    description: "Research financial inclusion strategies for rural communities",
    duration: "8 months",
    stipend: "₹22,000/month",
  },
]

export const educationOptions = [
  "B.Sc. Botany",
  "B.Sc. Environmental Science",
  "B.Tech Computer Science",
  "B.Com",
  "BBA",
  "B.A. Economics",
  "B.A. Social Work",
  "BCA",
  "B.Sc. Statistics",
  "B.Sc. Agriculture",
  "B.Tech Environmental",
  "Any Graduate",
]

export const skillsOptions = [
  "Research",
  "Communication",
  "Data Analysis",
  "Python",
  "Digital Marketing",
  "Social Media",
  "Project Management",
  "Financial Analysis",
  "Content Creation",
  "Field Work",
  "Healthcare Knowledge",
  "Analytics",
  "MS Office",
]

export const sectorOptions = [
  "Rural Development",
  "Environment",
  "Healthcare",
  "Technology",
  "Finance",
  "Education",
  "Agriculture",
  "Social Work",
]

export const locationOptions = [
  "Karnataka",
  "Maharashtra",
  "Delhi",
  "Tamil Nadu",
  "Andhra Pradesh",
  "Telangana",
  "West Bengal",
  "Gujarat",
  "Rajasthan",
  "Remote",
]
