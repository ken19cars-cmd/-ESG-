export type PlantMetric = {
  label: string;
  value: string;
  note: string;
};

export type FactorySite = {
  id: string;
  name: string;
  role: "總部" | "製造廠";
  place: string;
  country: string;
  lat: number;
  lng: number;
  /** Callout sits to this side of the pin so the cards do not cover each other. */
  anchor: "left" | "right";
  staff: string;
  scores: { overall: number; e: number; s: number; g: number };
  metrics: PlantMetric[];
};

export const factoryYear = "2025";

export const factorySites: FactorySite[] = [
  {
    id: "taipei",
    name: "台北總部",
    role: "總部",
    place: "台北市",
    country: "台灣",
    lat: 25.033,
    lng: 121.565,
    anchor: "right",
    staff: "420 人",
    scores: { overall: 84, e: 76, s: 86, g: 90 },
    metrics: [
      { label: "再生能源占比", value: "46%", note: "辦公室與實驗室" },
      { label: "員工流動率", value: "9.4%", note: "低於集團" },
      { label: "董事會出席率", value: "97%", note: "治理在總部彙整" },
    ],
  },
  {
    id: "suzhou",
    name: "蘇州廠",
    role: "製造廠",
    place: "工業園區",
    country: "中國",
    lat: 31.299,
    lng: 120.585,
    anchor: "left",
    staff: "1,860 人",
    scores: { overall: 73, e: 68, s: 75, g: 77 },
    metrics: [
      { label: "排放強度", value: "4.4", note: "tCO2e / 百萬營收" },
      { label: "廢棄物回收率", value: "79%", note: "產線包材為主" },
      { label: "職安事件", value: "1 件", note: "已結案" },
    ],
  },
  {
    id: "bacninh",
    name: "北寧廠",
    role: "製造廠",
    place: "北寧省",
    country: "越南",
    lat: 21.186,
    lng: 106.076,
    anchor: "right",
    staff: "2,400 人",
    scores: { overall: 70, e: 66, s: 74, g: 71 },
    metrics: [
      { label: "用水密集度", value: "1.9", note: "千噸 / 百萬營收" },
      { label: "人均訓練", value: "22 小時", note: "含職安課程" },
      { label: "在地採購", value: "41%", note: "組裝料件" },
    ],
  },
  {
    id: "clark",
    name: "克拉克廠",
    role: "製造廠",
    place: "克拉克自由港",
    country: "菲律賓",
    lat: 15.186,
    lng: 120.56,
    anchor: "right",
    staff: "980 人",
    scores: { overall: 76, e: 78, s: 73, g: 75 },
    metrics: [
      { label: "再生能源占比", value: "33%", note: "廠房屋頂光電" },
      { label: "職安事件", value: "0 件重大", note: "連續一年" },
      { label: "社區投入", value: "0.4 億", note: "周邊就業方案" },
    ],
  },
  {
    id: "rayong",
    name: "羅勇廠",
    role: "製造廠",
    place: "羅勇府",
    country: "泰國",
    lat: 12.681,
    lng: 101.277,
    anchor: "right",
    staff: "1,320 人",
    scores: { overall: 71, e: 69, s: 72, g: 73 },
    metrics: [
      { label: "廢棄物回收率", value: "71%", note: "金屬邊料" },
      { label: "員工流動率", value: "13.6%", note: "接近園區水準" },
      { label: "供應商評鑑", value: "64%", note: "一階供應商" },
    ],
  },
];
