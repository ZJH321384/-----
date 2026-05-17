const express = require('express');
const router = express.Router();
const dataStore = require('../services/DataStore');
const { EXAMINATION_TYPES } = require('../models/Examination');

// 获取所有检查项目类型
router.get('/types', (req, res) => {
  res.json({ success: true, data: EXAMINATION_TYPES });
});

// 获取患者的所有检查单
router.get('/patient/:patientId', (req, res) => {
  const orders = dataStore.getPatientExaminationOrders(req.params.patientId);
  res.json({ success: true, data: orders });
});

// 创建检查单
router.post('/', (req, res) => {
  try {
    const { patientId, examinationType, bodyPart } = req.body;
    
    // 获取检查类型信息
    const examTypeInfo = Object.values(EXAMINATION_TYPES).find(t => t.id === examinationType);
    if (!examTypeInfo) {
      return res.status(400).json({ success: false, message: '无效的检查类型' });
    }
    
    // 验证部位（如果需要）
    if (examTypeInfo.bodyParts && !bodyPart) {
      return res.status(400).json({ 
        success: false, 
        message: `请选择检查部位：${examTypeInfo.bodyParts.join('、')}` 
      });
    }
    
    const order = dataStore.createExaminationOrder({
      patientId,
      examinationType,
      examinationName: examTypeInfo.name + (bodyPart ? `(${bodyPart})` : ''),
      bodyPart,
      price: examTypeInfo.price
    });
    
    res.json({ success: true, data: order.toJSON() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 执行检查并获取结果
router.post('/:id/execute', (req, res) => {
  try {
    const order = dataStore.getExaminationOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: '检查单不存在' });
    }
    
    // 获取患者智能体来生成结果
    const PatientAgent = require('../services/PatientAgent');
    const agent = dataStore.getPatientAgent(order.patientId);
    
    if (!agent) {
      return res.status(404).json({ success: false, message: '患者智能体不存在' });
    }
    
    // 获取患者性别
    const patient = dataStore.getPatient(order.patientId);
    const gender = patient ? patient.gender : '男';
    
    // 生成检查结果
    const result = agent.generateExaminationResult(order.examinationType, order.bodyPart, gender);
    
    // 完成检查单
    const completedOrder = dataStore.completeExaminationOrder(req.params.id, result);
    
    res.json({ success: true, data: completedOrder.toJSON() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取检查单详情
router.get('/:id', (req, res) => {
  const order = dataStore.getExaminationOrder(req.params.id);
  if (order) {
    res.json({ success: true, data: order.toJSON() });
  } else {
    res.status(404).json({ success: false, message: '检查单不存在' });
  }
});

// 删除检查单
router.delete('/:id', (req, res) => {
  // 这里可以实现删除逻辑
  res.json({ success: true, message: '检查单已删除' });
});

module.exports = router;
