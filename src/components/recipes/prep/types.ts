export type PrepStorageFilter = "all" | "chiller" | "ambient" | "drafts";

export interface PrepRecipeListItem {
  id: string;
  name: string;
  code: string;
  station: string;
  batchLabel: string;
  keepsLabel: string;
  storageLabel: string;
  storageType: "chiller" | "ambient";
  usedInLabel: string;
  costLabel: string;
  statusLabel: string;
  isDraft: boolean;
}

export interface PrepIngredientRow {
  id: string;
  name: string;
  code: string;
  qty: number;
  unit: string;
  unitCostPerUnit: number;
  baselineNote?: string;
  isChanged?: boolean;
}

export interface PrepMethodStep {
  id: string;
  title: string;
  instruction: string;
}

export interface PrepUsedInDrink {
  id: string;
  name: string;
  meta: string;
  perLargeMl: number;
}

export interface PrepRecipeDetailData {
  id: string;
  name: string;
  code: string;
  version: number;
  liveStoresCount: number;
  batchLitres: number;
  portionSizeMl: number;
  keepsDays: number;
  keepsLabel: string;
  storageLabel: string;
  throwAwayIf: string;
  stationDetail: string;
  methodSummary: string;
  labelMadeAt: string;
  labelUseBy: string;
  labelBy: string;
  ingredients: PrepIngredientRow[];
  steps: PrepMethodStep[];
  usedInDrinks: PrepUsedInDrink[];
}

export const INITIAL_PREP_RECIPES: PrepRecipeListItem[] = [
  {
    id: "prep-cold-brew-conc",
    name: "Cold brew concentrate",
    code: "PR-CBC",
    station: "Bar",
    batchLabel: "4 L",
    keepsLabel: "7 days",
    storageLabel: "Chiller 2–4 °C",
    storageType: "chiller",
    usedInLabel: "3 drinks",
    costLabel: "₹180 / L",
    statusLabel: "Live",
    isDraft: false,
  },
  {
    id: "prep-salted-cream",
    name: "Salted cream",
    code: "PR-SLC",
    station: "Bar",
    batchLabel: "1 L",
    keepsLabel: "2 days",
    storageLabel: "Chiller 2–4 °C",
    storageType: "chiller",
    usedInLabel: "4 drinks",
    costLabel: "₹280 / L",
    statusLabel: "Live",
    isDraft: false,
  },
  {
    id: "prep-phin-base",
    name: "Phin coffee base",
    code: "PR-PHB",
    station: "Bar",
    batchLabel: "2 L",
    keepsLabel: "1 day",
    storageLabel: "Ambient",
    storageType: "ambient",
    usedInLabel: "5 drinks",
    costLabel: "₹155 / L",
    statusLabel: "Live",
    isDraft: false,
  },
  {
    id: "prep-brown-sugar",
    name: "Brown sugar syrup",
    code: "PR-BSS",
    station: "Bar",
    batchLabel: "2 L",
    keepsLabel: "14 days",
    storageLabel: "Ambient, sealed",
    storageType: "ambient",
    usedInLabel: "3 drinks",
    costLabel: "₹70 / L",
    statusLabel: "Live",
    isDraft: false,
  },
  {
    id: "prep-matcha-base",
    name: "Matcha base",
    code: "PR-MTB",
    station: "Bar",
    batchLabel: "1 L",
    keepsLabel: "1 day",
    storageLabel: "Chiller 2–4 °C",
    storageType: "chiller",
    usedInLabel: "2 drinks",
    costLabel: "₹640 / L",
    statusLabel: "v2 draft",
    isDraft: true,
  },
  {
    id: "prep-coconut-foam",
    name: "Coconut cream foam",
    code: "PR-CCF",
    station: "Bar",
    batchLabel: "1 L",
    keepsLabel: "2 days",
    storageLabel: "Chiller 2–4 °C",
    storageType: "chiller",
    usedInLabel: "1 drink",
    costLabel: "₹360 / L",
    statusLabel: "Live",
    isDraft: false,
  },
  {
    id: "prep-paneer-tikka",
    name: "Paneer tikka filling",
    code: "PR-PTF",
    station: "Kitchen",
    batchLabel: "2 kg",
    keepsLabel: "2 days",
    storageLabel: "Chiller 2–4 °C",
    storageType: "chiller",
    usedInLabel: "1 item",
    costLabel: "₹420 / kg",
    statusLabel: "Live",
    isDraft: false,
  },
];

export function getPrepDetailById(id: string): PrepRecipeDetailData {
  const match = INITIAL_PREP_RECIPES.find((p) => p.id === id);
  const name = match?.name ?? "Salted cream";
  const code = match?.code ?? "PR-SLC";

  return {
    id,
    name,
    code,
    version: 2,
    liveStoresCount: 12,
    batchLitres: 1,
    portionSizeMl: 45,
    keepsDays: 2,
    keepsLabel: "2 days from making",
    storageLabel: "Chiller 2–4 °C, lidded",
    throwAwayIf: "It separates or smells sour",
    stationDetail: "Bar · made at opening",
    methodSummary: "4 steps · 12 min, about 6 min hands-on",
    labelMadeAt: "Fri 2 Oct, 7:10 am",
    labelUseBy: "Sun 4 Oct, 7:10 am",
    labelBy: "Arun K. · Indiranagar",
    ingredients: [
      {
        id: "pi-1",
        name: "Fresh cream 25% (Amul)",
        code: "INV-CRM-25",
        qty: 700,
        unit: "ml",
        unitCostPerUnit: 0.24,
      },
      {
        id: "pi-2",
        name: "Whipping cream 35% (Rich's)",
        code: "INV-WHP-35",
        qty: 250,
        unit: "ml",
        unitCostPerUnit: 0.31,
      },
      {
        id: "pi-3",
        name: "Condensed milk (Amul)",
        code: "INV-CNDM-400",
        qty: 50,
        unit: "ml",
        unitCostPerUnit: 0.25,
      },
      {
        id: "pi-4",
        name: "Sea salt flakes",
        code: "INV-SALT-FLK",
        qty: 15,
        unit: "g",
        unitCostPerUnit: 0.5,
      },
      {
        id: "pi-5",
        name: "Tub, lid and label",
        code: "INV-PKG-TUB1",
        qty: 1,
        unit: "set",
        unitCostPerUnit: 14.5,
      },
    ],
    steps: [
      {
        id: "ps-1",
        title: "Chill",
        instruction: "Bowl and both creams below 5 °C",
      },
      {
        id: "ps-2",
        title: "Season",
        instruction: "Stir salt into the condensed milk until it dissolves",
      },
      {
        id: "ps-3",
        title: "Whip",
        instruction: "All in, 2 min to soft peaks",
      },
      {
        id: "ps-4",
        title: "Label and store",
        instruction: "Chiller 2–4 °C; keeps 2 days",
      },
    ],
    usedInDrinks: [
      {
        id: "rec_ca_phe_muoi",
        name: "Cà Phê Muối",
        meta: "Pilot from 19 Oct",
        perLargeMl: 45,
      },
      {
        id: "rec_coconut_coffee",
        name: "Coconut Coffee",
        meta: "Specialty · Bar",
        perLargeMl: 20,
      },
      {
        id: "rec_salted_matcha_cloud",
        name: "Salted Matcha Cloud",
        meta: "Matcha · Bar",
        perLargeMl: 35,
      },
      {
        id: "rec_phin_den_cream_top",
        name: "Phin Đen, cream top",
        meta: "Vietnamese · Bar",
        perLargeMl: 30,
      },
    ],
  };
}

export function generatePrepCode(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "";
  const chars =
    words.length === 1
      ? words[0].slice(0, 3).toUpperCase()
      : words
          .slice(0, 3)
          .map((w) => w[0]?.toUpperCase() ?? "")
          .join("");
  return `PR-${chars}`;
}
