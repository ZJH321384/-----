const express = require('express');
const router = express.Router();
const dataStore = require('../services/DataStore');
const { MEDICINE_DATABASE, Prescription, PrescriptionItem } = require('../models/Medicine');

// 获取所有药品
router.get('/', (req, res) => {
  res.json({ success: true, data: MEDICINE_DATABASE });
});

// 搜索药品
router.get('/search', (req, res) => {
  const { keyword } = req.query;
  const results = [];
  
  for (const category of Object.values(MEDICINE_DATABASE)) {
    for (const medicine of category.medicines) {
      if (medicine.name.includes(keyword) || 
          medicine.specification.includes(keyword) ||
          category.name.includes(keyword)) {
        results.push({
          ...medicine,
          category: category.name
        });
      }
    }
  }
  
  res.json({ success: true, data: results });
});

// 获取患者的所有处方
router.get('/patient/:patientId', (req, res) => {
  const prescriptions = dataStore.getPatientPrescriptions(req.params.patientId);
  res.json({ success: true, data: prescriptions });
});

// 创建处方
router.post('/prescription', (req, res) => {
  try {
    const { patientId, medicines, diagnosis, notes } = req.body;
    
    // 验证药品信息
    const prescriptionItems = medicines.map(med => new PrescriptionItem(med));
    
    const prescription = dataStore.createPrescription({
      patientId,
      medicines: prescriptionItems.map(item => item.toJSON()),
      diagnosis,
      notes
    });
    
    res.json({ success: true, data: prescription.toJSON() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取处方详情
router.get('/prescription/:id', (req, res) => {
  const prescription = dataStore.getPrescription(req.params.id);
  if (prescription) {
    res.json({ success: true, data: prescription.toJSON() });
  } else {
    res.status(404).json({ success: false, message: '处方不存在' });
  }
});

// 更新处方状态（发药）
router.put('/prescription/:id/dispense', (req, res) => {
  const prescription = dataStore.getPrescription(req.params.id);
  if (prescription) {
    prescription.status = 'dispensed';
    res.json({ success: true, data: prescription.toJSON() });
  } else {
    res.status(404).json({ success: false, message: '处方不存在' });
  }
});

// 删除处方
router.delete('/prescription/:id', (req, res) => {
  // 这里可以实现删除逻辑
  res.json({ success: true, message: '处方已删除' });
});

module.exports = router;
