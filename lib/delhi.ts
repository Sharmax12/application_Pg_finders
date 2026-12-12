// Search shortcuts only. A text match does not establish distance or availability.
export const delhiAreas = [
  {
    region: "West",
    places: [
      "Dwarka",
      "Kakrola",
      "Janakpuri",
      "Rajouri Garden",
      "Uttam Nagar",
      "Jaffarpur",
    ],
  },
  {
    region: "North",
    places: [
      "North Campus",
      "Vijay Nagar",
      "Kamla Nagar",
      "Mukherjee Nagar",
      "GTB Nagar",
      "Model Town",
    ],
  },
  {
    region: "South",
    places: [
      "South Campus",
      "Satya Niketan",
      "Hauz Khas",
      "Munirka",
      "Saket",
      "Malviya Nagar",
    ],
  },
  {
    region: "East",
    places: [
      "Laxmi Nagar",
      "Preet Vihar",
      "Geeta Colony",
      "Mayur Vihar",
      "Shahdara",
      "Karkardooma",
    ],
  },
  {
    region: "Central",
    places: [
      "Karol Bagh",
      "Rajinder Nagar",
      "Patel Nagar",
      "Rajendra Place",
      "Shadipur",
    ],
  },
  {
    region: "North West",
    places: [
      "Rohini",
      "Shahbad Daulatpur",
      "Pitampura",
      "Shalimar Bagh",
      "Bawana",
    ],
  },
  {
    region: "South East",
    places: [
      "Jamia Nagar",
      "Okhla",
      "Jasola",
      "Kalkaji",
      "Lajpat Nagar",
      "Govindpuri",
    ],
  },
];
export const campuses = [
  {
    name: "NSUT Dwarka",
    keys: ["nsut", "nsit", "nsut main", "nsut main campus"],
    areas: ["Dwarka", "Kakrola", "NSUT Dwarka"],
  },
  {
    name: "NSUT East",
    keys: ["nsut east campus"],
    areas: ["Geeta Colony", "Geeta Colony Campus", "NSUT East"],
  },
  {
    name: "NSUT West",
    keys: ["nsut west campus"],
    areas: ["Jaffarpur", "NSUT West"],
  },
  {
    name: "DU North",
    keys: ["du north campus", "north campus"],
    areas: [
      "North Campus",
      "Vijay Nagar",
      "Kamla Nagar",
      "GTB Nagar",
      "Maurice Nagar",
    ],
  },
  {
    name: "DU South",
    keys: ["du south campus", "south campus"],
    areas: ["South Campus", "Satya Niketan", "Dhaula Kuan", "Benito Juarez"],
  },
  {
    name: "DTU",
    keys: ["delhi technological university", "dce"],
    areas: ["DTU", "Shahbad Daulatpur", "Bawana Road", "Rohini"],
  },
  {
    name: "IIT Delhi",
    keys: ["iitd"],
    areas: ["IIT Delhi", "Hauz Khas", "Jia Sarai", "Katwaria Sarai"],
  },
  {
    name: "JNU",
    keys: ["jawaharlal nehru university"],
    areas: ["JNU", "Munirka", "Ber Sarai", "Vasant Kunj"],
  },
  {
    name: "Jamia",
    keys: ["jmi", "jamia millia islamia"],
    areas: ["Jamia Nagar", "Jamia Millia", "Okhla", "Batla House"],
  },
  {
    name: "IPU Dwarka",
    keys: ["ggsipu", "ipu", "guru gobind singh indraprastha university"],
    areas: ["GGSIPU", "Dwarka Sector 16", "Sector 16C", "Kakrola"],
  },
];
const synonyms = [
  ["Mukherjee Nagar", "Mukherji Nagar", "Mukherjee Ngr"],
  ["Laxmi Nagar", "Lakshmi Nagar"],
  ["Geeta Colony", "Gita Colony"],
  ["GTB Nagar", "Guru Tegh Bahadur Nagar"],
  ["Rajinder Nagar", "Rajendra Nagar"],
  ["Jaffarpur", "Jafarpur"],
  ["Pitampura", "Pitam Pura"],
  ["Satya Niketan", "Satya Nikethan"],
];
export const cityNames = [
  "Delhi",
  "New Delhi",
  "North Delhi",
  "South Delhi",
  "East Delhi",
  "West Delhi",
  "Central Delhi",
  "North West Delhi",
  "North East Delhi",
  "South West Delhi",
  "South East Delhi",
  "Shahdara",
];
export const isDelhiCity = (text: string) =>
  cityNames.some((city) => city.toLowerCase() === text.trim().toLowerCase());
export const cityFilter = cityNames
  .map((c) => 'city.ilike."' + c + '"')
  .join(",");
export function termsFor(value: string) {
  const clean = value.trim().replace(/\s+/g, " ").slice(0, 80);
  if (!clean) return [];
  const same = (key: string) => key.toLowerCase() === clean.toLowerCase();
  const terms = campuses.find((c) => same(c.name) || c.keys.some(same))
    ?.areas ??
    synonyms.find((group) => group.some(same)) ?? [clean];
  return [...new Set(terms)];
}
export function queryFor(value: string) {
  const terms = termsFor(value);
  return terms
    .flatMap((term) => {
      const escaped = term
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/[%_*]/g, (c) => "\\\\" + c);
      const columns =
        terms.length === 1
          ? ["title", "city", "address", "description"]
          : ["title", "address"];
      return columns.map((key) => key + '.ilike."%' + escaped + '%"');
    })
    .join(",");
}
