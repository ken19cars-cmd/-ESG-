export type PlantMetric = {
  label: string;
  value: string;
  note: string;
};

export type ScoreItem = {
  name: string;
  value: string;
  score: number;
  note: string;
};

export type PlantFact = {
  label: string;
  value: string;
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
  /** Site profile. Demo figures, not a filing. */
  facts: PlantFact[];
  /** Full item scores. Names follow the homepage performance table, plus plant operating items. */
  details: { e: ScoreItem[]; s: ScoreItem[]; g: ScoreItem[] };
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
    facts: [
      { label: "員工人數", value: "420 人" },
      { label: "設立年度", value: "2004" },
      { label: "使用面積", value: "8,600 ㎡" },
      { label: "主要業務", value: "總部、研發、實驗室" },
      { label: "土地權屬", value: "承租" },
      { label: "班別", value: "日班" },
      { label: "管理系統", value: "ISO 14001、ISO 45001" },
      { label: "最近稽核", value: "2025-09" },
    ],
    scores: { overall: 84, e: 76, s: 86, g: 90 },
    metrics: [
      { label: "再生能源占比", value: "46%", note: "辦公室與實驗室" },
      { label: "員工流動率", value: "9.4%", note: "低於集團" },
      { label: "董事會出席率", value: "97%", note: "治理在總部彙整" },
    ],
    details: {
      e: [
        { name: "溫室氣體排放強度", value: "2.4", score: 72, note: "tCO2e / 百萬營收" },
        { name: "再生能源使用占比", value: "46%", score: 70, note: "辦公室與實驗室" },
        { name: "用水密集度", value: "0.8", score: 78, note: "千噸 / 百萬營收" },
        { name: "廢棄物回收率", value: "81%", score: 84, note: "辦公與實驗室" },
        { name: "外購電力", value: "1,840 MWh", score: 80, note: "辦公室與實驗室" },
        { name: "一般廢棄物", value: "86 噸", score: 82, note: "資源回收為主" },
      ],
      s: [
        { name: "員工流動率", value: "9.4%", score: 90, note: "低於集團" },
        { name: "女性員工占比", value: "41%", score: 78, note: "職員為主" },
        { name: "本地員工占比", value: "98%", score: 90, note: "台灣籍" },
        { name: "職安事件", value: "0 件重大", score: 92, note: "辦公室" },
        { name: "人均訓練時數", value: "26 小時", score: 82, note: "含內控課程" },
        { name: "供應商評鑑覆蓋", value: "80%", score: 80, note: "總部採購" },
      ],
      g: [
        { name: "獨立董事席次", value: "3 / 7", score: 86, note: "符合" },
        { name: "董事會出席率", value: "97%", score: 97, note: "優於門檻" },
        { name: "功能性委員會", value: "審計 / 薪酬 / 永續", score: 90, note: "完備" },
        { name: "關係人交易揭露", value: "已完整揭露", score: 88, note: "查核通過" },
        { name: "內部控制聲明", value: "無重大缺失", score: 88, note: "查核通過" },
        { name: "誠信經營訓練", value: "100% 完成", score: 92, note: "符合" },
        { name: "申訴案件", value: "0 件", score: 94, note: "本年" },
      ],
    },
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
    facts: [
      { label: "員工人數", value: "1,860 人" },
      { label: "設立年度", value: "2011" },
      { label: "廠區面積", value: "86,000 ㎡" },
      { label: "主要業務", value: "精密金屬與組裝" },
      { label: "土地權屬", value: "自有" },
      { label: "班別", value: "三班" },
      { label: "管理系統", value: "ISO 14001、ISO 45001" },
      { label: "最近稽核", value: "2025-06" },
    ],
    scores: { overall: 73, e: 68, s: 75, g: 77 },
    metrics: [
      { label: "排放強度", value: "4.4", note: "tCO2e / 百萬營收" },
      { label: "廢棄物回收率", value: "79%", note: "產線包材為主" },
      { label: "職安事件", value: "1 件", note: "已結案" },
    ],
    details: {
      e: [
        { name: "溫室氣體排放強度", value: "4.4", score: 64, note: "tCO2e / 百萬營收" },
        { name: "再生能源使用占比", value: "16%", score: 58, note: "外購綠電為主" },
        { name: "用水密集度", value: "1.7", score: 66, note: "千噸 / 百萬營收" },
        { name: "廢棄物回收率", value: "79%", score: 84, note: "產線包材為主" },
        { name: "外購電力", value: "48,600 MWh", score: 60, note: "產線用電" },
        { name: "一般廢棄物", value: "1,240 噸", score: 68, note: "含包材" },
      ],
      s: [
        { name: "員工流動率", value: "11.6%", score: 74, note: "接近園區" },
        { name: "女性員工占比", value: "46%", score: 80, note: "組裝線較高" },
        { name: "本地員工占比", value: "97%", score: 84, note: "園區在地" },
        { name: "職安事件", value: "1 件", score: 64, note: "已結案" },
        { name: "人均訓練時數", value: "21 小時", score: 76, note: "含職安課程" },
        { name: "供應商評鑑覆蓋", value: "78%", score: 86, note: "一階供應商" },
      ],
      g: [
        { name: "內部控制聲明", value: "改善事項 1 項", score: 74, note: "追蹤中" },
        { name: "誠信經營訓練", value: "92% 完成", score: 76, note: "進行中" },
        { name: "關係人交易揭露", value: "已揭露", score: 81, note: "查核通過" },
        { name: "申訴案件", value: "2 件", score: 72, note: "已結案" },
      ],
    },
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
    facts: [
      { label: "員工人數", value: "2,400 人" },
      { label: "設立年度", value: "2016" },
      { label: "廠區面積", value: "72,000 ㎡" },
      { label: "主要業務", value: "電子組裝" },
      { label: "土地權屬", value: "承租園區廠房" },
      { label: "班別", value: "三班" },
      { label: "管理系統", value: "ISO 14001、ISO 45001" },
      { label: "最近稽核", value: "2025-04" },
    ],
    scores: { overall: 70, e: 66, s: 74, g: 71 },
    metrics: [
      { label: "用水密集度", value: "1.9", note: "千噸 / 百萬營收" },
      { label: "人均訓練", value: "22 小時", note: "含職安課程" },
      { label: "在地採購", value: "41%", note: "組裝料件" },
    ],
    details: {
      e: [
        { name: "溫室氣體排放強度", value: "4.9", score: 62, note: "tCO2e / 百萬營收" },
        { name: "再生能源使用占比", value: "11%", score: 58, note: "外購電力為主" },
        { name: "用水密集度", value: "1.9", score: 68, note: "千噸 / 百萬營收" },
        { name: "廢棄物回收率", value: "73%", score: 76, note: "包材回收" },
        { name: "外購電力", value: "36,200 MWh", score: 58, note: "組裝用電" },
        { name: "一般廢棄物", value: "980 噸", score: 64, note: "包材為主" },
      ],
      s: [
        { name: "員工流動率", value: "12.2%", score: 78, note: "組裝線" },
        { name: "女性員工占比", value: "62%", score: 86, note: "組裝線" },
        { name: "本地員工占比", value: "94%", score: 80, note: "北寧省" },
        { name: "職安事件", value: "0 件重大", score: 84, note: "本年" },
        { name: "人均訓練時數", value: "22 小時", score: 76, note: "含職安課程" },
        { name: "供應商評鑑覆蓋", value: "70%", score: 80, note: "在地供應商" },
        { name: "在地採購", value: "41%", score: 52, note: "組裝料件" },
      ],
      g: [
        { name: "內部控制聲明", value: "改善事項 2 項", score: 68, note: "追蹤中" },
        { name: "誠信經營訓練", value: "84% 完成", score: 70, note: "進行中" },
        { name: "關係人交易揭露", value: "已揭露", score: 75, note: "符合" },
        { name: "申訴案件", value: "3 件", score: 68, note: "已結案" },
      ],
    },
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
    facts: [
      { label: "員工人數", value: "980 人" },
      { label: "設立年度", value: "2018" },
      { label: "廠區面積", value: "41,000 ㎡" },
      { label: "主要業務", value: "模組組裝" },
      { label: "土地權屬", value: "自由港承租" },
      { label: "班別", value: "兩班" },
      { label: "管理系統", value: "ISO 14001、ISO 45001" },
      { label: "最近稽核", value: "2025-08" },
    ],
    scores: { overall: 76, e: 78, s: 73, g: 75 },
    metrics: [
      { label: "再生能源占比", value: "33%", note: "廠房屋頂光電" },
      { label: "職安事件", value: "0 件重大", note: "連續一年" },
      { label: "社區投入", value: "0.4 億", note: "周邊就業方案" },
    ],
    details: {
      e: [
        { name: "溫室氣體排放強度", value: "2.8", score: 76, note: "tCO2e / 百萬營收" },
        { name: "再生能源使用占比", value: "33%", score: 72, note: "廠房屋頂光電" },
        { name: "用水密集度", value: "1.2", score: 82, note: "千噸 / 百萬營收" },
        { name: "廢棄物回收率", value: "84%", score: 82, note: "金屬與包材" },
        { name: "外購電力", value: "18,400 MWh", score: 74, note: "含屋頂光電抵減" },
        { name: "一般廢棄物", value: "410 噸", score: 78, note: "金屬與包材" },
      ],
      s: [
        { name: "員工流動率", value: "12.8%", score: 70, note: "自由港人力" },
        { name: "女性員工占比", value: "48%", score: 76, note: "組裝為主" },
        { name: "本地員工占比", value: "91%", score: 78, note: "克拉克" },
        { name: "職安事件", value: "0 件重大", score: 86, note: "連續一年" },
        { name: "人均訓練時數", value: "20 小時", score: 68, note: "職安為主" },
        { name: "供應商評鑑覆蓋", value: "74%", score: 74, note: "一階供應商" },
        { name: "社區投入", value: "0.4 億", score: 67, note: "周邊就業方案" },
      ],
      g: [
        { name: "內部控制聲明", value: "無重大缺失", score: 78, note: "查核通過" },
        { name: "誠信經營訓練", value: "96% 完成", score: 76, note: "符合" },
        { name: "關係人交易揭露", value: "已揭露", score: 71, note: "符合" },
        { name: "申訴案件", value: "1 件", score: 76, note: "已結案" },
      ],
    },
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
    facts: [
      { label: "員工人數", value: "1,320 人" },
      { label: "設立年度", value: "2014" },
      { label: "廠區面積", value: "54,000 ㎡" },
      { label: "主要業務", value: "金屬加工" },
      { label: "土地權屬", value: "自有" },
      { label: "班別", value: "三班" },
      { label: "管理系統", value: "ISO 14001、ISO 45001" },
      { label: "最近稽核", value: "2025-03" },
    ],
    scores: { overall: 71, e: 69, s: 72, g: 73 },
    metrics: [
      { label: "廢棄物回收率", value: "71%", note: "金屬邊料" },
      { label: "員工流動率", value: "13.6%", note: "接近園區水準" },
      { label: "供應商評鑑", value: "64%", note: "一階供應商" },
    ],
    details: {
      e: [
        { name: "溫室氣體排放強度", value: "3.9", score: 66, note: "tCO2e / 百萬營收" },
        { name: "再生能源使用占比", value: "15%", score: 62, note: "外購電力為主" },
        { name: "用水密集度", value: "1.6", score: 74, note: "千噸 / 百萬營收" },
        { name: "廢棄物回收率", value: "71%", score: 74, note: "金屬邊料" },
        { name: "外購電力", value: "27,500 MWh", score: 66, note: "加工用電" },
        { name: "一般廢棄物", value: "760 噸", score: 70, note: "金屬邊料" },
      ],
      s: [
        { name: "員工流動率", value: "13.6%", score: 62, note: "接近園區水準" },
        { name: "女性員工占比", value: "39%", score: 72, note: "加工為主" },
        { name: "本地員工占比", value: "96%", score: 82, note: "羅勇府" },
        { name: "職安事件", value: "0 件重大", score: 80, note: "本年" },
        { name: "人均訓練時數", value: "24 小時", score: 82, note: "含職安課程" },
        { name: "供應商評鑑覆蓋", value: "64%", score: 64, note: "一階供應商" },
      ],
      g: [
        { name: "內部控制聲明", value: "改善事項 1 項", score: 70, note: "追蹤中" },
        { name: "誠信經營訓練", value: "90% 完成", score: 72, note: "進行中" },
        { name: "關係人交易揭露", value: "已揭露", score: 77, note: "符合" },
        { name: "申訴案件", value: "1 件", score: 74, note: "已結案" },
      ],
    },
  },
];
