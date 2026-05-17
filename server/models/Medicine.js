const { v4: uuidv4 } = require('uuid');

// 药品数据库
const MEDICINE_DATABASE = {
  antibiotics: {
    name: '抗生素类',
    medicines: [
      { id: 'med_001', name: '阿莫西林胶囊', specification: '0.25g×24粒', price: 12.5, manufacturer: '华北制药', dosage: '口服', frequency: '每日3次', unit: '粒' },
      { id: 'med_002', name: '头孢克肟片', specification: '0.1g×12片', price: 28.0, manufacturer: '白云山', dosage: '口服', frequency: '每日2次', unit: '片' },
      { id: 'med_003', name: '左氧氟沙星片', specification: '0.5g×6片', price: 35.0, manufacturer: '第一三共', dosage: '口服', frequency: '每日1次', unit: '片' },
      { id: 'med_004', name: '阿奇霉素片', specification: '0.25g×6片', price: 22.0, manufacturer: '辉瑞', dosage: '口服', frequency: '每日1次', unit: '片' },
      { id: 'med_005', name: '克拉霉素片', specification: '0.25g×8片', price: 18.5, manufacturer: '雅培', dosage: '口服', frequency: '每日2次', unit: '片' }
    ]
  },
  antipyretics: {
    name: '解热镇痛类',
    medicines: [
      { id: 'med_006', name: '对乙酰氨基酚片', specification: '0.5g×20片', price: 8.0, manufacturer: '强生', dosage: '口服', frequency: '必要时', unit: '片' },
      { id: 'med_007', name: '布洛芬缓释胶囊', specification: '0.3g×20粒', price: 15.0, manufacturer: '中美史克', dosage: '口服', frequency: '每日2次', unit: '粒' },
      { id: 'med_008', name: '双氯芬酸钠片', specification: '25mg×30片', price: 12.0, manufacturer: '诺华', dosage: '口服', frequency: '每日3次', unit: '片' },
      { id: 'med_009', name: '塞来昔布胶囊', specification: '0.2g×10粒', price: 45.0, manufacturer: '辉瑞', dosage: '口服', frequency: '每日1-2次', unit: '粒' }
    ]
  },
  cardiovascular: {
    name: '心脑血管类',
    medicines: [
      { id: 'med_010', name: '阿司匹林肠溶片', specification: '100mg×30片', price: 6.5, manufacturer: '拜耳', dosage: '口服', frequency: '每日1次', unit: '片' },
      { id: 'med_011', name: '阿托伐他汀钙片', specification: '20mg×7片', price: 38.0, manufacturer: '辉瑞', dosage: '口服', frequency: '每晚1次', unit: '片' },
      { id: 'med_012', name: '氨氯地平片', specification: '5mg×7片', price: 25.0, manufacturer: '辉瑞', dosage: '口服', frequency: '每日1次', unit: '片' },
      { id: 'med_013', name: '美托洛尔片', specification: '25mg×20片', price: 15.0, manufacturer: '阿斯利康', dosage: '口服', frequency: '每日2次', unit: '片' },
      { id: 'med_014', name: '硝酸甘油片', specification: '0.5mg×100片', price: 18.0, manufacturer: '北京益民', dosage: '舌下含服', frequency: '必要时', unit: '片' }
    ]
  },
  respiratory: {
    name: '呼吸系统类',
    medicines: [
      { id: 'med_015', name: '氨溴索片', specification: '30mg×20片', price: 12.0, manufacturer: '勃林格殷格翰', dosage: '口服', frequency: '每日3次', unit: '片' },
      { id: 'med_016', name: '复方甘草片', specification: '100片', price: 8.5, manufacturer: '天津力生', dosage: '口服', frequency: '每日3次', unit: '片' },
      { id: 'med_017', name: '孟鲁司特钠片', specification: '10mg×5片', price: 32.0, manufacturer: '默沙东', dosage: '口服', frequency: '每晚1次', unit: '片' },
      { id: 'med_018', name: '沙丁胺醇气雾剂', specification: '100μg×200揿', price: 28.0, manufacturer: '葛兰素史克', dosage: '吸入', frequency: '必要时', unit: '揿' }
    ]
  },
  digestive: {
    name: '消化系统类',
    medicines: [
      { id: 'med_019', name: '奥美拉唑肠溶胶囊', specification: '20mg×14粒', price: 18.0, manufacturer: '阿斯利康', dosage: '口服', frequency: '每日1-2次', unit: '粒' },
      { id: 'med_020', name: '多潘立酮片', specification: '10mg×30片', price: 12.5, manufacturer: '西安杨森', dosage: '口服', frequency: '每日3次', unit: '片' },
      { id: 'med_021', name: '蒙脱石散', specification: '3g×10袋', price: 15.0, manufacturer: '博福益普生', dosage: '口服', frequency: '每日3次', unit: '袋' },
      { id: 'med_022', name: '乳果糖口服溶液', specification: '100ml', price: 28.0, manufacturer: '雅培', dosage: '口服', frequency: '每日1-2次', unit: 'ml' },
      { id: 'med_023', name: '复方消化酶胶囊', specification: '20粒', price: 35.0, manufacturer: '韩林', dosage: '口服', frequency: '每日3次', unit: '粒' }
    ]
  },
  metabolic: {
    name: '代谢类',
    medicines: [
      { id: 'med_024', name: '二甲双胍片', specification: '0.5g×20片', price: 8.0, manufacturer: '中美上海施贵宝', dosage: '口服', frequency: '每日2-3次', unit: '片' },
      { id: 'med_025', name: '格列美脲片', specification: '2mg×30片', price: 25.0, manufacturer: '赛诺菲', dosage: '口服', frequency: '每日1次', unit: '片' },
      { id: 'med_026', name: '阿卡波糖片', specification: '50mg×30片', price: 35.0, manufacturer: '拜耳', dosage: '口服', frequency: '每日3次', unit: '片' },
      { id: 'med_027', name: '胰岛素注射液', specification: '300单位/3ml', price: 68.0, manufacturer: '诺和诺德', dosage: '皮下注射', frequency: '遵医嘱', unit: '单位' }
    ]
  },
  nervous: {
    name: '神经系统类',
    medicines: [
      { id: 'med_028', name: '佐匹克隆片', specification: '7.5mg×12片', price: 22.0, manufacturer: '赛诺菲', dosage: '口服', frequency: '睡前', unit: '片' },
      { id: 'med_029', name: '阿普唑仑片', specification: '0.4mg×20片', price: 12.0, manufacturer: '江苏恩华', dosage: '口服', frequency: '睡前', unit: '片' },
      { id: 'med_030', name: '甲钴胺片', specification: '0.5mg×20片', price: 28.0, manufacturer: '卫材', dosage: '口服', frequency: '每日3次', unit: '片' }
    ]
  },
  vitamins: {
    name: '维生素及营养类',
    medicines: [
      { id: 'med_031', name: '维生素C片', specification: '0.1g×100片', price: 5.0, manufacturer: '东北制药', dosage: '口服', frequency: '每日3次', unit: '片' },
      { id: 'med_032', name: '维生素B1片', specification: '10mg×100片', price: 4.5, manufacturer: '天津力生', dosage: '口服', frequency: '每日3次', unit: '片' },
      { id: 'med_033', name: '复合维生素B片', specification: '100片', price: 8.0, manufacturer: '上海信谊', dosage: '口服', frequency: '每日3次', unit: '片' },
      { id: 'med_034', name: '钙尔奇D片', specification: '60片', price: 58.0, manufacturer: '惠氏', dosage: '口服', frequency: '每日1-2次', unit: '片' }
    ]
  },
  external: {
    name: '外用药类',
    medicines: [
      { id: 'med_035', name: '莫匹罗星软膏', specification: '5g', price: 18.0, manufacturer: '中美史克', dosage: '外用', frequency: '每日3次', unit: 'g' },
      { id: 'med_036', name: '红霉素软膏', specification: '10g', price: 3.5, manufacturer: '北京双吉', dosage: '外用', frequency: '每日2次', unit: 'g' },
      { id: 'med_037', name: '炉甘石洗剂', specification: '100ml', price: 8.0, manufacturer: '上海运佳', dosage: '外用', frequency: '每日多次', unit: 'ml' },
      { id: 'med_038', name: '碘伏消毒液', specification: '100ml', price: 6.0, manufacturer: '江西草珊瑚', dosage: '外用', frequency: '必要时', unit: 'ml' }
    ]
  }
};

class Prescription {
  constructor(data = {}) {
    this.id = data.id || uuidv4();
    this.patientId = data.patientId;
    this.medicines = data.medicines || [];
    this.totalPrice = data.totalPrice || 0;
    this.diagnosis = data.diagnosis || '';
    this.notes = data.notes || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.status = data.status || 'pending'; // pending, dispensed
  }

  calculateTotalPrice() {
    this.totalPrice = this.medicines.reduce((total, med) => {
      return total + (med.price * med.quantity);
    }, 0);
    return this.totalPrice;
  }

  toJSON() {
    return {
      id: this.id,
      patientId: this.patientId,
      medicines: this.medicines,
      totalPrice: this.totalPrice,
      diagnosis: this.diagnosis,
      notes: this.notes,
      createdAt: this.createdAt,
      status: this.status
    };
  }
}

class PrescriptionItem {
  constructor(data = {}) {
    this.medicineId = data.medicineId;
    this.name = data.name;
    this.specification = data.specification;
    this.manufacturer = data.manufacturer;
    this.price = data.price;
    this.quantity = data.quantity || 1;
    this.dosage = data.dosage;
    this.frequency = data.frequency;
    this.unit = data.unit;
    this.usage = data.usage || '';
    this.days = data.days || 7;
  }

  toJSON() {
    return {
      medicineId: this.medicineId,
      name: this.name,
      specification: this.specification,
      manufacturer: this.manufacturer,
      price: this.price,
      quantity: this.quantity,
      dosage: this.dosage,
      frequency: this.frequency,
      unit: this.unit,
      usage: this.usage,
      days: this.days
    };
  }
}

module.exports = {
  MEDICINE_DATABASE,
  Prescription,
  PrescriptionItem
};
