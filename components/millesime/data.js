export const GARAGE = {
  name: "MILLESIME AUTO",
  address: "43 A Rue de Ruelisheim",
  city: "68200 Mulhouse",
  phone: "06 83 56 78 02",
  phoneHref: "tel:+33683567802",
  contacts: [
    { name: "Mohamed Khodja", role: "Patron du garage", phone: "06 83 56 78 02", phoneHref: "tel:+33683567802" },
    { name: "Manel", role: "Cheffe des ventes", phone: "06 52 23 99 02", phoneHref: "tel:+33652239902" },
    { name: "Adel", role: "Chef des ventes", phone: "06 51 02 23 28", phoneHref: "tel:+33651022328" },
  ],
  email: "millesime.auto@orange.fr",
  tiktok: "https://www.tiktok.com/@millesime.auto",
  rating: 4.9,
  reviewCount: 127,
  transportFee: 200,
};

export const NAV_LINKS = [
  { label: "Véhicules Neufs", href: "#neufs" },
  { label: "Véhicules d'Occasion", href: "#occasions" },
  { label: "Services Garage", href: "#services" },
  { label: "Avis", href: "#avis" },
  { label: "Contact", href: "#contact" },
];

export const NEW_VEHICLES = [
  {
    id: "n1",
    name: "Dacia Duster Journey",
    version: "1.2 TCe 130 – 4x2",
    image: "/images/neuf-suv.png",
    year: 2026,
    fuel: "Essence",
    gearbox: "Manuelle",
    km: 0,
    priceHT: 21900,
  },
  {
    id: "n2",
    name: "Renault Clio Evolution",
    version: "1.0 TCe 90",
    image: "/images/neuf-citadine.png",
    year: 2026,
    fuel: "Essence",
    gearbox: "Manuelle",
    km: 0,
    priceHT: 16490,
  },
  {
    id: "n3",
    name: "Skoda Octavia Selection",
    version: "2.0 TDI 150 DSG",
    image: "/images/neuf-berline.png",
    year: 2026,
    fuel: "Diesel",
    gearbox: "Automatique",
    km: 0,
    priceHT: 27490,
  },
  {
    id: "n4",
    name: "Toyota Hilux Double Cabine",
    version: "2.8 D-4D 204 – 4x4",
    image: "/images/neuf-pickup.png",
    year: 2026,
    fuel: "Diesel",
    gearbox: "Automatique",
    km: 0,
    priceHT: 34900,
  },
];

export const USED_VEHICLES = [
  {
    id: "o1",
    name: "Peugeot 308 SW Allure",
    version: "1.5 BlueHDi 130",
    image: "/images/occasion-break.png",
    year: 2021,
    fuel: "Diesel",
    gearbox: "Manuelle",
    km: 78500,
    priceHT: 12500,
  },
  {
    id: "o2",
    name: "Volkswagen Golf VIII Life",
    version: "1.0 TSI 110",
    image: "/images/occasion-compacte.png",
    year: 2020,
    fuel: "Essence",
    gearbox: "Manuelle",
    km: 64200,
    priceHT: 13750,
  },
  {
    id: "o3",
    name: "Toyota Land Cruiser",
    version: "2.8 D-4D 204 – 4x4",
    image: "/images/occasion-4x4.png",
    year: 2019,
    fuel: "Diesel",
    gearbox: "Automatique",
    km: 112000,
    priceHT: 31250,
  },
];

export const REVIEWS = [
  {
    name: "Karim B.",
    location: "Oran, Algérie",
    text: "Achat d'un Duster neuf pour l'export : prix HT très compétitif, papiers prêts rapidement et transport organisé sans souci. Équipe sérieuse, je recommande !",
  },
  {
    name: "Sophie L.",
    location: "Mulhouse",
    text: "Révision complète faite dans la journée, devis respecté au centime près. Accueil chaleureux et conseils honnêtes. Mon garage de confiance.",
  },
  {
    name: "Mehdi A.",
    location: "Tunis, Tunisie",
    text: "Très bonne expérience pour une occasion exportée vers la Tunisie. Véhicule conforme à l'annonce, suivi par téléphone du début à la fin.",
  },
];

export const OPENING_HOURS = [
  { day: "Lundi – Vendredi", hours: "08h30 – 12h00 / 14h00 – 18h30" },
  { day: "Samedi", hours: "08h00 – 16h00" },
  { day: "Dimanche", hours: "Sur rendez-vous" },
];

const euro = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export const formatPrice = (value) => euro.format(value);
export const toTTC = (ht) => Math.round(ht * 1.2);
export const formatKm = (km) => `${new Intl.NumberFormat("fr-FR").format(km)} km`;
