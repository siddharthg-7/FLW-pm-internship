export interface LanguageMeta {
  code: string
  name: string
  nativeName: string
  dir?: "ltr" | "rtl"
}

export const LANGUAGES: LanguageMeta[] = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা" },
  { code: "mr", name: "Marathi", nativeName: "मराठी" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം" },
  { code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ" },
  { code: "as", name: "Assamese", nativeName: "অসমীয়া" },
  { code: "ur", name: "Urdu", nativeName: "اردو", dir: "rtl" },
  { code: "ks", name: "Kashmiri", nativeName: "کٲشُر / कॉशुर", dir: "rtl" },
  { code: "sd", name: "Sindhi", nativeName: "سنڌي / सिन्धी", dir: "rtl" },
  { code: "ne", name: "Nepali", nativeName: "नेपाली" },
  { code: "doi", name: "Dogri", nativeName: "डोगरी" },
  { code: "kok", name: "Konkani", nativeName: "कोंकणी" },
  { code: "mni", name: "Manipuri", nativeName: "মৈতৈলোন্" },
  { code: "mai", name: "Maithili", nativeName: "मैथिली" },
  { code: "sat", name: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ" },
  { code: "sa", name: "Sanskrit", nativeName: "संस्कृतम्" },
  { code: "brx", name: "Bodo", nativeName: "बड़ो" },
  { code: "ilo", name: "Indian English", nativeName: "Indian English" },
  { code: "lus", name: "Mizo", nativeName: "Mizo ṭawng" },
  { code: "kkh", name: "Khasi", nativeName: "Ka Ktien Khasi" },
  { code: "bho", name: "Bhojpuri", nativeName: "भोजपुरी" },
]

export const LOCALES = LANGUAGES.map((l) => l.code)

export function getLanguageByCode(code: string): LanguageMeta {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0]
}
