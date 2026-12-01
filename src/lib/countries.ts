/** Destination countries offered at checkout, grouped the way freight is sold. */
export interface Country {
  code: string;
  name: string;
  region: string;
}

export const COUNTRIES: Country[] = [
  { code: "US", name: "United States", region: "Americas" },
  { code: "CA", name: "Canada", region: "Americas" },
  { code: "MX", name: "Mexico", region: "Americas" },
  { code: "BR", name: "Brazil", region: "Americas" },
  { code: "CL", name: "Chile", region: "Americas" },
  { code: "CO", name: "Colombia", region: "Americas" },

  { code: "GB", name: "United Kingdom", region: "Europe" },
  { code: "IE", name: "Ireland", region: "Europe" },
  { code: "DE", name: "Germany", region: "Europe" },
  { code: "FR", name: "France", region: "Europe" },
  { code: "NL", name: "Netherlands", region: "Europe" },
  { code: "BE", name: "Belgium", region: "Europe" },
  { code: "ES", name: "Spain", region: "Europe" },
  { code: "IT", name: "Italy", region: "Europe" },
  { code: "PL", name: "Poland", region: "Europe" },
  { code: "SE", name: "Sweden", region: "Europe" },
  { code: "NO", name: "Norway", region: "Europe" },
  { code: "CH", name: "Switzerland", region: "Europe" },

  { code: "AE", name: "United Arab Emirates", region: "Middle East & Africa" },
  { code: "SA", name: "Saudi Arabia", region: "Middle East & Africa" },
  { code: "QA", name: "Qatar", region: "Middle East & Africa" },
  { code: "IL", name: "Israel", region: "Middle East & Africa" },
  { code: "TR", name: "Türkiye", region: "Middle East & Africa" },
  { code: "ZA", name: "South Africa", region: "Middle East & Africa" },
  { code: "NG", name: "Nigeria", region: "Middle East & Africa" },
  { code: "KE", name: "Kenya", region: "Middle East & Africa" },
  { code: "EG", name: "Egypt", region: "Middle East & Africa" },

  { code: "IN", name: "India", region: "Asia & Pacific" },
  { code: "NP", name: "Nepal", region: "Asia & Pacific" },
  { code: "BD", name: "Bangladesh", region: "Asia & Pacific" },
  { code: "LK", name: "Sri Lanka", region: "Asia & Pacific" },
  { code: "PK", name: "Pakistan", region: "Asia & Pacific" },
  { code: "SG", name: "Singapore", region: "Asia & Pacific" },
  { code: "MY", name: "Malaysia", region: "Asia & Pacific" },
  { code: "TH", name: "Thailand", region: "Asia & Pacific" },
  { code: "VN", name: "Vietnam", region: "Asia & Pacific" },
  { code: "ID", name: "Indonesia", region: "Asia & Pacific" },
  { code: "PH", name: "Philippines", region: "Asia & Pacific" },
  { code: "JP", name: "Japan", region: "Asia & Pacific" },
  { code: "KR", name: "South Korea", region: "Asia & Pacific" },
  { code: "AU", name: "Australia", region: "Asia & Pacific" },
  { code: "NZ", name: "New Zealand", region: "Asia & Pacific" },
];

export const COUNTRY_REGIONS = [
  "Americas",
  "Europe",
  "Middle East & Africa",
  "Asia & Pacific",
] as const;

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function countryName(code: string | null | undefined): string {
  if (!code) return "—";
  return BY_CODE.get(code)?.name ?? code;
}
