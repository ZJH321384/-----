const express = require('express');
const router = express.Router();
const dataStore = require('../services/DataStore');
const PatientAgent = require('../services/PatientAgent');

// 获取所有患者
router.get('/', (req, res) => {
  const patients = dataStore.getAllPatients();
  res.json({ success: true, data: patients });
});

// 获取当前患者
router.get('/current', (req, res) => {
  const patient = dataStore.getCurrentPatient();
  if (patient) {
    res.json({ success: true, data: patient.toJSON() });
  } else {
    res.json({ success: false, message: '当前没有患者' });
  }
});

// 生成新患者
router.post('/new', async (req, res) => {
  try {
    // 创建患者智能体
    const agent = new PatientAgent();
    const patient = agent.generatePatient();
    
    // 保存到数据存储
    dataStore.createPatient(patient.toJSON());
    dataStore.setPatientAgent(patient.id, agent);
    
    // 获取患者初始描述（使用大模型生成）
    const initialDescription = await agent.getInitialDescription();
    
    res.json({
      success: true,
      data: {
        patient: patient.toJSON(),
        initialDescription: initialDescription
      }
    });
  } catch (error) {
    console.error('创建患者错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取指定患者
router.get('/:id', (req, res) => {
  const patient = dataStore.getPatient(req.params.id);
  if (patient) {
    res.json({ success: true, data: patient.toJSON() });
  } else {
    res.status(404).json({ success: false, message: '患者不存在' });
  }
});

// 与患者对话
router.post('/:id/chat', async (req, res) => {
  const { question } = req.body;
  const agent = dataStore.getPatientAgent(req.params.id);
  
  if (!agent) {
    return res.status(404).json({ success: false, message: '患者智能体不存在' });
  }
  
  try {
    const response = await agent.answerQuestion(question);
    res.json({ success: true, data: response });
  } catch (error) {
    console.error('对话错误:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 获取患者对话历史
router.get('/:id/chat-history', (req, res) => {
  const agent = dataStore.getPatientAgent(req.params.id);
  
  if (!agent) {
    return res.status(404).json({ success: false, message: '患者智能体不存在' });
  }
  
  res.json({ success: true, data: agent.conversationHistory });
});

// 更新患者信息
router.put('/:id', (req, res) => {
  const patient = dataStore.updatePatient(req.params.id, req.body);
  if (patient) {
    res.json({ success: true, data: patient.toJSON() });
  } else {
    res.status(404).json({ success: false, message: '患者不存在' });
  }
});

// 获取患者正确诊断（用于评估）
router.get('/:id/diagnosis', (req, res) => {
  const agent = dataStore.getPatientAgent(req.params.id);
  
  if (!agent) {
    return res.status(404).json({ success: false, message: '患者智能体不存在' });
  }
  
  res.json({
    success: true,
    data: {
      diagnosis: agent.getCorrectDiagnosis(),
      recommendedTreatment: agent.getRecommendedTreatment()
    }
  });
});

module.exports = router;
