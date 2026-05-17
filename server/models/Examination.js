const { v4: uuidv4 } = require('uuid');

// 血常规参考值（最新临床标准）
const BLOOD_TEST_REFERENCE = {
  WBC: { name: '白细胞计数', unit: '×10⁹/L', min: 4.0, max: 10.0 },
  RBC: { name: '红细胞计数', unit: '×10¹²/L', minMale: 4.3, maxMale: 5.8, minFemale: 3.8, maxFemale: 5.1 },
  HGB: { name: '血红蛋白', unit: 'g/L', minMale: 130, maxMale: 175, minFemale: 115, maxFemale: 150 },
  HCT: { name: '红细胞压积', unit: '%', minMale: 40, maxMale: 50, minFemale: 35, maxFemale: 45 },
  MCV: { name: '平均红细胞体积', unit: 'fL', min: 82, max: 100 },
  MCH: { name: '平均红细胞血红蛋白量', unit: 'pg', min: 27, max: 34 },
  MCHC: { name: '平均红细胞血红蛋白浓度', unit: 'g/L', min: 316, max: 354 },
  PLT: { name: '血小板计数', unit: '×10⁹/L', min: 125, max: 350 },
  NEUT: { name: '中性粒细胞百分比', unit: '%', min: 50, max: 70 },
  LYMPH: { name: '淋巴细胞百分比', unit: '%', min: 20, max: 40 },
  MONO: { name: '单核细胞百分比', unit: '%', min: 3, max: 10 },
  EO: { name: '嗜酸性粒细胞百分比', unit: '%', min: 0.5, max: 5 },
  BASO: { name: '嗜碱性粒细胞百分比', unit: '%', min: 0, max: 1 },
  NEUT_ABS: { name: '中性粒细胞绝对值', unit: '×10⁹/L', min: 2.0, max: 7.0 },
  LYMPH_ABS: { name: '淋巴细胞绝对值', unit: '×10⁹/L', min: 0.8, max: 4.0 },
  MONO_ABS: { name: '单核细胞绝对值', unit: '×10⁹/L', min: 0.12, max: 0.8 },
  EO_ABS: { name: '嗜酸性粒细胞绝对值', unit: '×10⁹/L', min: 0.02, max: 0.5 },
  BASO_ABS: { name: '嗜碱性粒细胞绝对值', unit: '×10⁹/L', min: 0, max: 0.1 },
  RDW_CV: { name: '红细胞分布宽度CV', unit: '%', min: 11.5, max: 14.5 },
  RDW_SD: { name: '红细胞分布宽度SD', unit: 'fL', min: 35, max: 56 },
  PDW: { name: '血小板分布宽度', unit: 'fL', min: 15, max: 17 },
  MPV: { name: '平均血小板体积', unit: 'fL', min: 7, max: 11 }
};

// 检查项目定义
const EXAMINATION_TYPES = {
  bloodRoutine: {
    id: 'blood_routine',
    name: '血常规',
    category: '实验室检查',
    price: 25,
    description: '全血细胞计数及分类',
    referenceValues: BLOOD_TEST_REFERENCE
  },
  ctScan: {
    id: 'ct_scan',
    name: 'CT检查',
    category: '影像学检查',
    price: 280,
    description: '计算机断层扫描',
    bodyParts: ['头部', '胸部', '腹部', '盆腔', '脊柱', '四肢']
  },
  xRay: {
    id: 'x_ray',
    name: 'X光检查',
    category: '影像学检查',
    price: 60,
    description: 'X射线摄影',
    bodyParts: ['胸部', '腹部', '骨骼', '关节']
  },
  ultrasound: {
    id: 'ultrasound',
    name: '超声检查',
    category: '影像学检查',
    price: 120,
    description: 'B超检查',
    bodyParts: ['腹部', '心脏', '甲状腺', '乳腺', '泌尿系']
  },
  urineRoutine: {
    id: 'urine_routine',
    name: '尿常规',
    category: '实验室检查',
    price: 15,
    description: '尿液常规检查'
  },
  stoolRoutine: {
    id: 'stool_routine',
    name: '大便常规',
    category: '实验室检查',
    price: 15,
    description: '粪便常规检查'
  },
  liverFunction: {
    id: 'liver_function',
    name: '肝功能',
    category: '实验室检查',
    price: 80,
    description: '肝脏功能检测'
  },
  kidneyFunction: {
    id: 'kidney_function',
    name: '肾功能',
    category: '实验室检查',
    price: 60,
    description: '肾脏功能检测'
  },
  bloodSugar: {
    id: 'blood_sugar',
    name: '血糖',
    category: '实验室检查',
    price: 20,
    description: '血糖检测'
  },
  lipidProfile: {
    id: 'lipid_profile',
    name: '血脂',
    category: '实验室检查',
    price: 70,
    description: '血脂全套检测'
  },
  crp: {
    id: 'crp',
    name: 'C反应蛋白',
    category: '实验室检查',
    price: 35,
    description: 'C反应蛋白检测'
  },
  fluA: {
    id: 'flu_a',
    name: '甲流检测',
    category: '实验室检查',
    price: 80,
    description: '甲型流感病毒核酸检测'
  },
  fluB: {
    id: 'flu_b',
    name: '乙流检测',
    category: '实验室检查',
    price: 80,
    description: '乙型流感病毒核酸检测'
  },
  covid19: {
    id: 'covid_19',
    name: '新冠检测',
    category: '实验室检查',
    price: 60,
    description: '新型冠状病毒核酸检测'
  },
  mycoplasma: {
    id: 'mycoplasma',
    name: '支原体检测',
    category: '实验室检查',
    price: 100,
    description: '肺炎支原体核酸检测'
  }
};

class ExaminationOrder {
  constructor(data = {}) {
    this.id = data.id || uuidv4();
    this.patientId = data.patientId;
    this.examinationType = data.examinationType;
    this.examinationName = data.examinationName;
    this.bodyPart = data.bodyPart || null;
    this.price = data.price || 0;
    this.status = data.status || 'pending'; // pending, completed
    this.result = data.result || null;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.completedAt = data.completedAt || null;
  }

  toJSON() {
    return {
      id: this.id,
      patientId: this.patientId,
      examinationType: this.examinationType,
      examinationName: this.examinationName,
      bodyPart: this.bodyPart,
      price: this.price,
      status: this.status,
      result: this.result,
      createdAt: this.createdAt,
      completedAt: this.completedAt
    };
  }
}

module.exports = {
  ExaminationOrder,
  EXAMINATION_TYPES,
  BLOOD_TEST_REFERENCE
};
