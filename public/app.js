// 医疗问诊模拟系统 - 完全重写
const API_BASE_URL = '/api';

// 全局状态
let currentPatient = null;
let currentPrescription = [];
let currentExaminations = []; // 保存已开检查单
let examinationTypes = {};
let medicineDatabase = {};
let medicalRecords = [];
let currentRecordId = null;

// 语音服务
const speechService = {
    isSupported: 'speechSynthesis' in window,
    
    playNotificationSound() {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(1000, audioContext.currentTime + 0.1);
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
    },
    
    speak(text) {
        if (!this.isSupported) {
            console.log('浏览器不支持语音合成功能');
            return;
        }
        
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'zh-CN';
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.volume = 1;
        
        const voices = window.speechSynthesis.getVoices();
        const chineseVoice = voices.find(v => v.lang.startsWith('zh') && v.name.includes('Female')) || 
                            voices.find(v => v.lang.startsWith('zh'));
        if (chineseVoice) {
            utterance.voice = chineseVoice;
        }
        
        window.speechSynthesis.speak(utterance);
    },
    
    callPatient(patientName) {
        this.playNotificationSound();
        
        setTimeout(() => {
            const message = `请${patientName}到诊室就诊`;
            this.speak(message);
        }, 350);
    }
};

// 初始化语音服务
document.addEventListener('DOMContentLoaded', () => {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = () => {
            console.log('语音引擎已就绪');
        };
    }
});

// DOM 元素
const elements = {
    // 导航
    navTabs: document.querySelectorAll('.nav-tab'),
    tabContents: document.querySelectorAll('.tab-content'),
    
    // 患者信息
    patientInfo: document.getElementById('patientInfo'),
    newPatientBtn: document.getElementById('newPatientBtn'),
    resetBtn: document.getElementById('resetBtn'),
    endConsultationBtn: document.getElementById('endConsultationBtn'),
    
    // 聊天
    chatMessages: document.getElementById('chatMessages'),
    chatInput: document.getElementById('chatInput'),
    sendBtn: document.getElementById('sendBtn'),
    
    // 检查
    examTypeSelect: document.getElementById('examTypeSelect'),
    bodyPartGroup: document.getElementById('bodyPartGroup'),
    bodyPartSelect: document.getElementById('bodyPartSelect'),
    addExamBtn: document.getElementById('addExamBtn'),
    examListContent: document.getElementById('examListContent'),
    
    // 药品
    medicineSearch: document.getElementById('medicineSearch'),
    searchMedicineBtn: document.getElementById('searchMedicineBtn'),
    medicineCategories: document.getElementById('medicineCategories'),
    medicineList: document.getElementById('medicineList'),
    prescriptionItems: document.getElementById('prescriptionItems'),
    diagnosisInput: document.getElementById('diagnosisInput'),
    prescriptionNotes: document.getElementById('prescriptionNotes'),
    savePrescriptionBtn: document.getElementById('savePrescriptionBtn'),
    totalMedicines: document.getElementById('totalMedicines'),
    totalPrice: document.getElementById('totalPrice'),
    dosageFrequency: document.getElementById('dosageFrequency'),
    dosageAmount: document.getElementById('dosageAmount'),
    dosageUnit: document.getElementById('dosageUnit'),
    dosageTime: document.getElementById('dosageTime'),
    dosageDuration: document.getElementById('dosageDuration'),
    
    // 病历 - 新的
    recordList: document.getElementById('recordList'),
    recordCount: document.getElementById('recordCount'),
    saveRecordBtn: document.getElementById('saveRecordBtn'),
    newRecordBtn: document.getElementById('newRecordBtn'),
    exportRecordsBtn: document.getElementById('exportRecordsBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    recordStatus: document.getElementById('recordStatus'),
    
    // 病历表单字段
    mrName: document.getElementById('mrName'),
    mrGender: document.getElementById('mrGender'),
    mrAge: document.getElementById('mrAge'),
    mrDate: document.getElementById('mrDate'),
    mrChiefComplaint: document.getElementById('mrChiefComplaint'),
    mrPresentIllness: document.getElementById('mrPresentIllness'),
    mrTemperature: document.getElementById('mrTemperature'),
    mrPulse: document.getElementById('mrPulse'),
    mrRespiration: document.getElementById('mrRespiration'),
    mrBloodPressure: document.getElementById('mrBloodPressure'),
    mrPhysicalExam: document.getElementById('mrPhysicalExam'),
    mrAuxiliary: document.getElementById('mrAuxiliary'),
    mrDiagnosis: document.getElementById('mrDiagnosis'),
    mrTreatment: document.getElementById('mrTreatment'),
    mrDoctorSignature: document.getElementById('mrDoctorSignature'),
    mrSignatureDate: document.getElementById('mrSignatureDate'),
    
    // 弹窗
    examResultModal: document.getElementById('examResultModal'),
    examResultContent: document.getElementById('examResultContent'),
    prescriptionModal: document.getElementById('prescriptionModal'),
    prescriptionDetailContent: document.getElementById('prescriptionDetailContent'),
};

// 初始化
async function init() {
    loadLocalRecords();
    setupEventListeners();
    await loadExaminationTypes();
    await loadMedicineDatabase();
    renderMedicineCategories();
    renderRecordList();
    updateRecordCount();
}

// 设置事件监听
function setupEventListeners() {
    // 导航标签
    elements.navTabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });
    
    // 新患者
    elements.newPatientBtn.addEventListener('click', createNewPatient);
    elements.resetBtn.addEventListener('click', resetGame);
    elements.endConsultationBtn.addEventListener('click', endConsultation);
    
    // 聊天
    elements.sendBtn.addEventListener('click', sendMessage);
    elements.chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
    
    // 检查
    elements.addExamBtn.addEventListener('click', addExamination);
    elements.examTypeSelect.addEventListener('change', handleExamTypeChange);
    
    // 药品
    elements.searchMedicineBtn.addEventListener('click', searchMedicine);
    elements.savePrescriptionBtn.addEventListener('click', savePrescription);
    
    // 病历
    elements.saveRecordBtn.addEventListener('click', saveCurrentRecord);
    elements.newRecordBtn.addEventListener('click', createNewRecord);
    elements.exportRecordsBtn.addEventListener('click', exportRecords);
    elements.clearAllBtn.addEventListener('click', clearAllRecords);
    
    // 弹窗关闭
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal').classList.add('hidden');
        });
    });
}

// 切换标签
function switchTab(tabName) {
    elements.navTabs.forEach(tab => tab.classList.toggle('active', tab.dataset.tab === tabName));
    
    const tabMap = {
        'consultation': 'consultationTab',
        'examination': 'examinationTab',
        'prescription': 'prescriptionTab',
        'medical-record': 'medicalRecordTab'
    };
    
    elements.tabContents.forEach(content => {
        content.classList.toggle('active', content.id === tabMap[tabName]);
    });
}

// 创建新患者
async function createNewPatient() {
    try {
        const response = await fetch(`${API_BASE_URL}/patients/new`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                currentPatient = data.data.patient;
                renderPatientInfo();
                speechService.callPatient(currentPatient.name);
                renderInitialMessage(data.data.initialDescription);
                enableControls();
                
                currentPrescription = [];
                currentExaminations = []; // 重置检查单
                renderPrescriptionItems();
                renderExaminationList();
                
                createNewRecordFromPatient();
                return;
            }
        }
    } catch (error) {
        console.log('后端不可用，使用本地模式');
    }
    
    createNewPatientLocal();
}

function createNewPatientLocal() {
    const names = ['张伟', '李娜', '王芳', '刘洋', '陈静'];
    const symptomsList = ['发热咳嗽', '腹痛腹泻', '头痛头晕', '胸闷气短'];
    
    currentPatient = {
        id: 'patient_' + Date.now(),
        name: names[Math.floor(Math.random() * names.length)],
        gender: Math.random() > 0.5 ? '男' : '女',
        age: Math.floor(Math.random() * 40) + 20,
        symptoms: symptomsList[Math.floor(Math.random() * symptomsList.length)],
        medicalHistory: []
    };
    
    renderPatientInfo();
    speechService.callPatient(currentPatient.name);
    
    const initialMessage = `医生您好，我${currentPatient.symptoms}已经好几天了，请帮我看看。`;
    renderInitialMessage(initialMessage);
    enableControls();
    
    currentPrescription = [];
    currentExaminations = []; // 重置检查单
    renderPrescriptionItems();
    renderExaminationList();
    
    createNewRecordFromPatient();
}

// 从患者创建病历
function createNewRecordFromPatient() {
    if (!currentPatient) return;
    
    const record = {
        id: 'record_' + Date.now(),
        patientId: currentPatient.id,
        patientName: currentPatient.name,
        patientGender: currentPatient.gender,
        patientAge: currentPatient.age,
        date: new Date().toLocaleString('zh-CN'),
        chiefComplaint: currentPatient.symptoms || '',
        presentIllness: '',
        temperature: '36.5',
        pulse: '80',
        respiration: '20',
        bloodPressure: '120/80',
        physicalExam: '',
        auxiliary: '',
        diagnosis: '',
        treatment: '',
        doctorSignature: '',
        signatureDate: new Date().toISOString().split('T')[0],
        createdAt: Date.now()
    };
    
    medicalRecords.push(record);
    currentRecordId = record.id;
    loadRecordToForm(record);
    saveLocalRecords();
    renderRecordList();
    updateRecordCount();
}

// 创建空病历
function createNewRecord() {
    const record = {
        id: 'record_' + Date.now(),
        patientId: '',
        patientName: '',
        patientGender: '',
        patientAge: '',
        date: new Date().toLocaleString('zh-CN'),
        chiefComplaint: '',
        presentIllness: '',
        temperature: '36.5',
        pulse: '80',
        respiration: '20',
        bloodPressure: '120/80',
        physicalExam: '',
        auxiliary: '',
        diagnosis: '',
        treatment: '',
        doctorSignature: '',
        signatureDate: new Date().toISOString().split('T')[0],
        createdAt: Date.now()
    };
    
    medicalRecords.push(record);
    currentRecordId = record.id;
    loadRecordToForm(record);
    saveLocalRecords();
    renderRecordList();
    updateRecordCount();
}

// 加载病历到表单
function loadRecordToForm(record) {
    elements.mrName.value = record.patientName || '';
    elements.mrGender.value = record.patientGender || '';
    elements.mrAge.value = record.patientAge || '';
    elements.mrDate.textContent = record.date;
    elements.mrChiefComplaint.value = record.chiefComplaint || '';
    elements.mrPresentIllness.value = record.presentIllness || '';
    elements.mrTemperature.value = record.temperature || '36.5';
    elements.mrPulse.value = record.pulse || '80';
    elements.mrRespiration.value = record.respiration || '20';
    elements.mrBloodPressure.value = record.bloodPressure || '120/80';
    elements.mrPhysicalExam.value = record.physicalExam || '';
    elements.mrAuxiliary.value = record.auxiliary || '';
    elements.mrDiagnosis.value = record.diagnosis || '';
    elements.mrTreatment.value = record.treatment || '';
    elements.mrDoctorSignature.value = record.doctorSignature || '';
    elements.mrSignatureDate.value = record.signatureDate || new Date().toISOString().split('T')[0];
    
    elements.recordStatus.textContent = '💾 已加载';
}

// 保存当前病历
function saveCurrentRecord() {
    if (!currentRecordId) {
        createNewRecord();
        return;
    }
    
    const recordIndex = medicalRecords.findIndex(r => r.id === currentRecordId);
    if (recordIndex === -1) return;
    
    const record = medicalRecords[recordIndex];
    record.patientName = elements.mrName.value;
    record.patientGender = elements.mrGender.value;
    record.patientAge = elements.mrAge.value;
    record.chiefComplaint = elements.mrChiefComplaint.value;
    record.presentIllness = elements.mrPresentIllness.value;
    record.temperature = elements.mrTemperature.value;
    record.pulse = elements.mrPulse.value;
    record.respiration = elements.mrRespiration.value;
    record.bloodPressure = elements.mrBloodPressure.value;
    record.physicalExam = elements.mrPhysicalExam.value;
    record.auxiliary = elements.mrAuxiliary.value;
    record.diagnosis = elements.mrDiagnosis.value;
    record.treatment = elements.mrTreatment.value;
    record.doctorSignature = elements.mrDoctorSignature.value;
    record.signatureDate = elements.mrSignatureDate.value;
    record.updatedAt = Date.now();
    
    saveLocalRecords();
    renderRecordList();
    elements.recordStatus.textContent = '✅ 已保存';
    
    setTimeout(() => {
        elements.recordStatus.textContent = '💾 本地';
    }, 2000);
}

// 渲染病历列表
function renderRecordList() {
    if (medicalRecords.length === 0) {
        elements.recordList.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">📝</span>
                <p>暂无病历</p>
            </div>
        `;
        return;
    }
    
    elements.recordList.innerHTML = medicalRecords.map(record => `
        <div class="record-item ${record.id === currentRecordId ? 'active' : ''}" data-id="${record.id}">
            <div class="record-item-name">${record.patientName || '未命名'}</div>
            <div class="record-item-date">${record.date}</div>
            <div class="record-item-preview">${record.chiefComplaint || '无主诉'}</div>
        </div>
    `).join('');
    
    elements.recordList.querySelectorAll('.record-item').forEach(item => {
        item.addEventListener('click', () => {
            const recordId = item.dataset.id;
            const record = medicalRecords.find(r => r.id === recordId);
            if (record) {
                currentRecordId = recordId;
                loadRecordToForm(record);
                renderRecordList();
            }
        });
    });
}

// 更新病历计数
function updateRecordCount() {
    elements.recordCount.textContent = `${medicalRecords.length}条`;
}

// 本地存储
const STORAGE_KEY = 'medical_records_v2';

function saveLocalRecords() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(medicalRecords));
    } catch (e) {
        console.error('保存失败:', e);
    }
}

function loadLocalRecords() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            medicalRecords = JSON.parse(saved);
        }
    } catch (e) {
        console.error('加载失败:', e);
        medicalRecords = [];
    }
}

function exportRecords() {
    const dataStr = JSON.stringify(medicalRecords, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `病历_${new Date().toLocaleDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function clearAllRecords() {
    medicalRecords = [];
    currentRecordId = null;
    saveLocalRecords();
    renderRecordList();
    updateRecordCount();
    
    // 清空表单
    elements.mrName.value = '';
    elements.mrGender.value = '';
    elements.mrAge.value = '';
    elements.mrChiefComplaint.value = '';
    elements.mrPresentIllness.value = '';
    elements.mrPhysicalExam.value = '';
    elements.mrAuxiliary.value = '';
    elements.mrDiagnosis.value = '';
    elements.mrTreatment.value = '';
    
    elements.recordStatus.textContent = '💾 本地';
}

// 渲染患者信息
function renderPatientInfo() {
    if (!currentPatient) {
        elements.patientInfo.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">👤</span>
                <p>暂无患者</p>
                <p class="empty-hint">点击"新患者"开始问诊</p>
            </div>
        `;
        return;
    }
    
    elements.patientInfo.innerHTML = `
        <div class="patient-avatar">${currentPatient.gender === '女' ? '👩' : '👨'}</div>
        <div class="patient-name">${currentPatient.name}</div>
        <div class="patient-details">
            <div>${currentPatient.gender} · ${currentPatient.age}岁</div>
        </div>
        <div class="patient-symptoms">
            <div class="symptom-tag">${currentPatient.symptoms || '未知症状'}</div>
        </div>
    `;
}

// 渲染初始消息
function renderInitialMessage(message) {
    elements.chatMessages.innerHTML = `
        <div class="chat-message patient">
            <div class="message-avatar">👤</div>
            <div class="message-content">${message}</div>
        </div>
    `;
}

// 发送消息
async function sendMessage() {
    const message = elements.chatInput.value.trim();
    if (!message || !currentPatient) return;
    
    elements.chatMessages.innerHTML += `
        <div class="chat-message doctor">
            <div class="message-avatar">👨‍⚕️</div>
            <div class="message-content">${message}</div>
        </div>
    `;
    
    elements.chatInput.value = '';
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
    
    try {
        const response = await fetch(`${API_BASE_URL}/patients/${currentPatient.id}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: message })
        });
        
        if (response.ok) {
            const data = await response.json();
            // 支持多种返回格式
            let reply = null;
            
            // 最新格式：{ success: true, data: { answer: "...", history: [...] } }
            if (data.success && data.data && data.data.answer) {
                reply = data.data.answer;
            } 
            // 其他可能的格式
            else if (data.answer) {
                reply = data.answer;
            } 
            else if (data.data) {
                if (typeof data.data === 'object') {
                    reply = data.data.answer || data.data;
                } else {
                    reply = data.data;
                }
            }
            
            if (reply) {
                if (typeof reply === 'object') {
                    reply = JSON.stringify(reply);
                }
                renderPatientReply(String(reply));
                return;
            }
        }
    } catch (e) {
        console.log('使用本地回复');
    }
    
    renderPatientReply('好的医生，我明白了。还有其他问题吗？');
}

function renderPatientReply(reply) {
    let safeReply = String(reply || '');
    if (safeReply === '[object Object]') {
        safeReply = '好的，我明白了';
    }
    // 清理多余的换行和空白
    safeReply = safeReply.trim().replace(/\n\s*\n/g, '\n').replace(/\n/g, '<br>');
    elements.chatMessages.innerHTML += `
        <div class="chat-message patient">
            <div class="message-avatar">👤</div>
            <div class="message-content">${safeReply}</div>
        </div>
    `;
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

// 启用控件
function enableControls() {
    if (elements.chatInput) elements.chatInput.disabled = false;
    if (elements.sendBtn) elements.sendBtn.disabled = false;
    if (elements.addExamBtn) elements.addExamBtn.disabled = false;
    if (elements.savePrescriptionBtn) elements.savePrescriptionBtn.disabled = false;
    if (elements.endConsultationBtn) elements.endConsultationBtn.disabled = false;
}

// 加载检查类型
async function loadExaminationTypes() {
    try {
        const response = await fetch(`${API_BASE_URL}/examinations/types`);
        if (response.ok) {
            const data = await response.json();
            if (data.success) {
                examinationTypes = data.data;
                renderExamTypes();
            }
        }
    } catch (e) {
        console.log('使用本地检查类型');
    }
    
    // 无论后端是否可用，都设置基础检查类型
    if (!examinationTypes || Object.keys(examinationTypes).length === 0) {
        examinationTypes = {
            'bloodRoutine': { id: 'blood_routine', name: '血常规', category: '实验室检查', price: 25 },
            'ctScan': { id: 'ct_scan', name: 'CT检查', category: '影像学检查', price: 280, bodyParts: ['头部', '胸部', '腹部', '盆腔', '脊柱', '四肢'] },
            'xRay': { id: 'x_ray', name: 'X光检查', category: '影像学检查', price: 60, bodyParts: ['胸部', '腹部', '骨骼', '关节'] },
            'ultrasound': { id: 'ultrasound', name: 'B超检查', category: '影像学检查', price: 120, bodyParts: ['腹部', '心脏', '甲状腺', '乳腺', '泌尿系'] },
            'urineRoutine': { id: 'urine_routine', name: '尿常规', category: '实验室检查', price: 15 },
            'stoolRoutine': { id: 'stool_routine', name: '大便常规', category: '实验室检查', price: 15 },
            'liverFunction': { id: 'liver_function', name: '肝功能', category: '实验室检查', price: 80 },
            'kidneyFunction': { id: 'kidney_function', name: '肾功能', category: '实验室检查', price: 60 },
            'bloodSugar': { id: 'blood_sugar', name: '血糖', category: '实验室检查', price: 20 },
            'lipidProfile': { id: 'lipid_profile', name: '血脂', category: '实验室检查', price: 70 },
            'crp': { id: 'crp', name: 'C反应蛋白', category: '实验室检查', price: 35 },
            'fluA': { id: 'flu_a', name: '甲流检测', category: '实验室检查', price: 80 },
            'fluB': { id: 'flu_b', name: '乙流检测', category: '实验室检查', price: 80 },
            'covid19': { id: 'covid_19', name: '新冠检测', category: '实验室检查', price: 60 },
            'mycoplasma': { id: 'mycoplasma', name: '支原体检测', category: '实验室检查', price: 100 }
        };
    }
    renderExamTypes();
}

function renderExamTypes() {
    let optionsHtml = '<option value="">请选择检查项目</option>';
    
    // 处理两种数据格式：对象数组或键值对
    if (Array.isArray(examinationTypes)) {
        optionsHtml += examinationTypes.map(type => {
            const name = type.name || type.id || type;
            const id = type.id || name;
            return `<option value="${id}">${name}</option>`;
        }).join('');
    } else if (typeof examinationTypes === 'object') {
        optionsHtml += Object.entries(examinationTypes).map(([key, value]) => {
            const name = value.name || key;
            const id = value.id || key;
            return `<option value="${id}">${name}</option>`;
        }).join('');
    }
    
    elements.examTypeSelect.innerHTML = optionsHtml;
}

function handleExamTypeChange() {
    const examTypeId = elements.examTypeSelect.value;
    if (!examTypeId) {
        elements.bodyPartGroup.classList.add('hidden');
        return;
    }
    
    // 找到对应的检查类型配置
    let examType = null;
    if (Array.isArray(examinationTypes)) {
        examType = examinationTypes.find(t => t.id === examTypeId);
    } else if (typeof examinationTypes === 'object') {
        examType = Object.values(examinationTypes).find(t => t.id === examTypeId);
        if (!examType) {
            examType = examinationTypes[examTypeId];
        }
    }
    
    if (examType && examType.bodyParts && examType.bodyParts.length > 0) {
        elements.bodyPartGroup.classList.remove('hidden');
        elements.bodyPartSelect.innerHTML = `
            <option value="">请选择部位</option>
            ${examType.bodyParts.map(part => `<option value="${part}">${part}</option>`).join('')}
        `;
    } else {
        elements.bodyPartGroup.classList.add('hidden');
    }
}

function addExamination() {
    const examTypeId = elements.examTypeSelect.value;
    if (!examTypeId) return;
    
    let examTypeName = examTypeId;
    let examType = null;
    
    if (Array.isArray(examinationTypes)) {
        examType = examinationTypes.find(t => t.id === examTypeId);
        if (examType) examTypeName = examType.name || examTypeId;
    } else if (typeof examinationTypes === 'object') {
        examType = Object.values(examinationTypes).find(t => t.id === examTypeId);
        if (!examType) {
            examType = examinationTypes[examTypeId];
        }
        if (examType) examTypeName = examType.name || examTypeId;
    }
    
    const bodyPart = elements.bodyPartSelect.value;
    const examItem = {
        id: 'exam_' + Date.now(),
        type: examTypeId,
        typeName: examTypeName,
        bodyPart: bodyPart,
        date: new Date().toLocaleString('zh-CN'),
        result: null
    };
    
    currentExaminations.push(examItem);
    renderExaminationList();
}

async function showExamResult(id) {
    const examItem = currentExaminations.find(exam => exam.id === id);
    if (!examItem || !currentPatient) return;
    
    elements.examResultModal.classList.remove('hidden');
    
    if (examItem.result) {
        renderExamResult(examItem);
        return;
    }
    
    elements.examResultContent.innerHTML = `
        <div class="exam-result">
            <h4>正在获取检查结果...</h4>
            <p>请稍候...</p>
        </div>
    `;
    
    try {
        const createResponse = await fetch(`${API_BASE_URL}/examinations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                patientId: currentPatient.id,
                examinationType: examItem.type, 
                bodyPart: examItem.bodyPart 
            })
        });
        
        if (createResponse.ok) {
            const createData = await createResponse.json();
            if (createData.success && createData.data) {
                const examOrderId = createData.data.id;
                
                const executeResponse = await fetch(`${API_BASE_URL}/examinations/${examOrderId}/execute`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });
                
                if (executeResponse.ok) {
                    const executeData = await executeResponse.json();
                    if (executeData.success && executeData.data) {
                        examItem.result = executeData.data.result;
                        renderExamResult(examItem);
                        return;
                    }
                }
            }
        }
        
        renderExamResultPlaceholder(examItem);
        
    } catch (e) {
        console.log('获取检查结果失败:', e);
        renderExamResultPlaceholder(examItem);
    }
}

function renderExamResult(examItem) {
    const result = examItem.result;
    let resultHtml = '';
    const examName = examItem.typeName || examItem.type;
    let auxiliaryText = '';
    
    if (result && result.type === 'blood_routine') {
        const abnormalItems = Object.values(result.items || {}).filter(item => item.isAbnormal);
        
        if (abnormalItems.length > 0) {
            auxiliaryText = `${examName}异常指标：\n`;
            abnormalItems.forEach(item => {
                auxiliaryText += `• ${item.name} ${item.value}${item.unit || ''}（${item.abnormalDirection}，参考值${item.reference}）\n`;
            });
            updateAuxiliaryExam(auxiliaryText);
        }
        
        resultHtml = `
            <h4>${examName} - ${examItem.date}</h4>
            <div class="blood-test-result">
                <h5>${result.description || '血常规检查结果'}</h5>
                <div class="blood-test-items">
                    ${Object.values(result.items || {}).map(item => `
                        <div class="blood-test-item ${item.isAbnormal ? 'abnormal' : ''}">
                            <span class="item-name">${item.name}</span>
                            <span class="item-value">${item.value}</span>
                            <span class="item-unit">${item.unit || ''}</span>
                            <span class="item-reference">(${item.reference || '正常'})</span>
                            ${item.isAbnormal ? `<span class="abnormal-flag">${item.abnormalDirection}</span>` : ''}
                        </div>
                    `).join('')}
                </div>
                <p class="result-summary">${result.summary || '检查完成'}</p>
            </div>
        `;
    } else if (result && result.description) {
        if (result.type === 'crp' && result.isAbnormal) {
            auxiliaryText = `${examName}：${result.value}${result.unit}（↑，参考值${result.reference}${result.unit}）`;
            updateAuxiliaryExam(auxiliaryText);
        } else if (result.type !== 'crp') {
            auxiliaryText = `${examName}${examItem.bodyPart ? '（' + examItem.bodyPart + '）' : ''}：\n${result.description}`;
            updateAuxiliaryExam(auxiliaryText);
        }
        
        resultHtml = `
            <h4>${examName}${examItem.bodyPart ? ' - ' + examItem.bodyPart : ''} - ${examItem.date}</h4>
            <div class="exam-description">
                <p>${result.description}</p>
            </div>
        `;
    } else if (result) {
        const findings = result.findings || result.ctFindings || result.description || '';
        if (findings) {
            auxiliaryText = `${examName}${examItem.bodyPart ? '（' + examItem.bodyPart + '）' : ''}：\n${findings}`;
            updateAuxiliaryExam(auxiliaryText);
        }
        
        resultHtml = `
            <h4>${examName}${examItem.bodyPart ? ' - ' + examItem.bodyPart : ''} - ${examItem.date}</h4>
            <div class="exam-description">
                <p>${findings || '检查完成'}</p>
            </div>
        `;
    } else {
        resultHtml = `
            <h4>${examName}${examItem.bodyPart ? ' - ' + examItem.bodyPart : ''} - ${examItem.date}</h4>
            <p>检查结果正常。</p>
        `;
    }
    
    elements.examResultContent.innerHTML = `<div class="exam-result">${resultHtml}</div>`;
}

function updateAuxiliaryExam(text) {
    const currentValue = elements.mrAuxiliary.value || '';
    if (currentValue && !currentValue.includes(text.split('\n')[0])) {
        elements.mrAuxiliary.value = currentValue + '\n\n' + text;
    } else if (!currentValue) {
        elements.mrAuxiliary.value = text;
    }
}

function renderExamResultPlaceholder(examItem) {
    const examName = examItem.typeName || examItem.type;
    elements.examResultContent.innerHTML = `
        <div class="exam-result">
            <h4>${examName}${examItem.bodyPart ? ' - ' + examItem.bodyPart : ''} - ${examItem.date}</h4>
            <p>检查结果正常。</p>
        </div>
    `;
}

function renderExaminationList() {
    if (currentExaminations.length === 0) {
        elements.examListContent.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">🔬</span>
                <p>暂无检查单</p>
            </div>
        `;
        return;
    }
    
    elements.examListContent.innerHTML = currentExaminations.map(examItem => `
        <div class="exam-item">
            <div>
                <div class="exam-type">${examItem.typeName || examItem.type}${examItem.bodyPart ? ' - ' + examItem.bodyPart : ''}</div>
                <div class="exam-date">${examItem.date}</div>
            </div>
            <button class="btn btn-sm btn-secondary" onclick="showExamResult('${examItem.id}')">查看报告</button>
        </div>
    `).join('');
}

// 加载药品数据库
async function loadMedicineDatabase() {
    try {
        const response = await fetch(`${API_BASE_URL}/medicines`);
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.data && typeof data.data === 'object') {
                // 转换数据格式
                const converted = {};
                for (const [key, category] of Object.entries(data.data)) {
                    if (category && category.medicines) {
                        converted[category.name || key] = category.medicines;
                    }
                }
                if (Object.keys(converted).length > 0) {
                    medicineDatabase = converted;
                    return;
                }
            }
        }
    } catch (e) {
        console.log('使用本地药品数据');
    }
    
    medicineDatabase = {
        '解热镇痛药': [
            { name: '布洛芬', price: 15.5, spec: '0.4g×20片', usage: '口服' },
            { name: '对乙酰氨基酚', price: 12.0, spec: '0.5g×10片', usage: '口服' },
            { name: '阿司匹林', price: 8.5, spec: '0.3g×30片', usage: '口服' },
            { name: '双氯芬酸钠', price: 22.0, spec: '25mg×20片', usage: '口服' },
            { name: '萘普生', price: 18.0, spec: '0.25g×24片', usage: '口服' },
            { name: '吲哚美辛', price: 15.0, spec: '25mg×100片', usage: '口服' }
        ],
        '抗生素': [
            { name: '阿莫西林', price: 25.0, spec: '0.5g×20粒', usage: '口服' },
            { name: '头孢拉定', price: 35.0, spec: '0.5g×12粒', usage: '口服' },
            { name: '头孢克肟', price: 48.0, spec: '100mg×6粒', usage: '口服' },
            { name: '左氧氟沙星', price: 32.0, spec: '0.1g×12片', usage: '口服' },
            { name: '阿奇霉素', price: 45.0, spec: '0.25g×6片', usage: '口服' },
            { name: '罗红霉素', price: 28.0, spec: '150mg×12片', usage: '口服' },
            { name: '甲硝唑', price: 12.0, spec: '0.2g×21片', usage: '口服' },
            { name: '替硝唑', price: 25.0, spec: '0.5g×8片', usage: '口服' }
        ],
        '消化系统': [
            { name: '奥美拉唑', price: 45.0, spec: '20mg×14粒', usage: '口服' },
            { name: '多潘立酮', price: 18.0, spec: '10mg×30片', usage: '口服' },
            { name: '兰索拉唑', price: 58.0, spec: '30mg×14粒', usage: '口服' },
            { name: '雷贝拉唑', price: 68.0, spec: '20mg×7粒', usage: '口服' },
            { name: '铝碳酸镁', price: 28.0, spec: '0.5g×20片', usage: '口服' },
            { name: '枸橼酸铋钾', price: 22.0, spec: '0.3g×40片', usage: '口服' },
            { name: '乳果糖', price: 35.0, spec: '100ml:50g', usage: '口服' },
            { name: '蒙脱石散', price: 15.0, spec: '3g×10袋', usage: '口服' }
        ],
        '呼吸系统': [
            { name: '氨溴索', price: 28.0, spec: '30mg×20片', usage: '口服' },
            { name: '乙酰半胱氨酸', price: 42.0, spec: '200mg×12片', usage: '口服' },
            { name: '复方甘草片', price: 8.0, spec: '100片', usage: '口服' },
            { name: '右美沙芬', price: 25.0, spec: '15mg×12片', usage: '口服' },
            { name: '沙丁胺醇', price: 18.0, spec: '2mg×20片', usage: '口服' },
            { name: '茶碱缓释片', price: 32.0, spec: '0.1g×24片', usage: '口服' }
        ],
        '心血管系统': [
            { name: '氨氯地平', price: 35.0, spec: '5mg×28片', usage: '口服' },
            { name: '硝苯地平', price: 15.0, spec: '10mg×100片', usage: '口服' },
            { name: '美托洛尔', price: 28.0, spec: '25mg×20片', usage: '口服' },
            { name: '阿托伐他汀', price: 68.0, spec: '20mg×7片', usage: '口服' },
            { name: '辛伐他汀', price: 35.0, spec: '20mg×14片', usage: '口服' },
            { name: '氯吡格雷', price: 98.0, spec: '75mg×7片', usage: '口服' }
        ],
        '抗过敏药': [
            { name: '氯雷他定', price: 25.0, spec: '10mg×14片', usage: '口服' },
            { name: '西替利嗪', price: 22.0, spec: '10mg×12片', usage: '口服' },
            { name: '依巴斯汀', price: 45.0, spec: '10mg×7片', usage: '口服' },
            { name: '孟鲁司特', price: 58.0, spec: '10mg×7片', usage: '口服' },
            { name: '酮替芬', price: 12.0, spec: '1mg×60片', usage: '口服' }
        ],
        '降糖药': [
            { name: '二甲双胍', price: 18.0, spec: '0.5g×20片', usage: '口服' },
            { name: '格列美脲', price: 35.0, spec: '2mg×12片', usage: '口服' },
            { name: '格列齐特', price: 28.0, spec: '80mg×60片', usage: '口服' },
            { name: '阿卡波糖', price: 58.0, spec: '50mg×30片', usage: '口服' },
            { name: '瑞格列奈', price: 42.0, spec: '1mg×30片', usage: '口服' }
        ],
        '维生素': [
            { name: '维生素C', price: 12.0, spec: '100mg×100片', usage: '口服' },
            { name: '维生素B1', price: 8.0, spec: '10mg×100片', usage: '口服' },
            { name: '维生素B6', price: 8.0, spec: '10mg×100片', usage: '口服' },
            { name: '复合维生素B', price: 15.0, spec: '100片', usage: '口服' },
            { name: '碳酸钙D3', price: 68.0, spec: '60片', usage: '口服' }
        ]
    };
}

function renderMedicineCategories() {
    if (!medicineDatabase || typeof medicineDatabase !== 'object') {
        medicineDatabase = {};
    }
    
    const categories = Object.keys(medicineDatabase);
    if (categories.length === 0) {
        medicineDatabase = {
            '解热镇痛药': [
                { name: '布洛芬', price: 15.5 },
                { name: '对乙酰氨基酚', price: 12.0 }
            ],
            '抗生素': [
                { name: '阿莫西林', price: 25.0 },
                { name: '头孢拉定', price: 35.0 }
            ]
        };
        return renderMedicineCategories();
    }
    
    elements.medicineCategories.innerHTML = categories.map((cat, i) => `
        <button class="category-tab ${i === 0 ? 'active' : ''}" data-category="${cat}">${cat}</button>
    `).join('');
    
    elements.medicineCategories.querySelectorAll('.category-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            elements.medicineCategories.querySelectorAll('.category-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderMedicineList(btn.dataset.category);
        });
    });
    
    renderMedicineList(categories[0]);
}

function renderMedicineList(category) {
    const medicines = medicineDatabase[category] || [];
    if (!Array.isArray(medicines)) {
        elements.medicineList.innerHTML = '<div class="empty-state">暂无药品数据</div>';
        return;
    }
    elements.medicineList.innerHTML = medicines.map((med, index) => {
        if (!med || typeof med !== 'object') return '';
        const price = med.price || 0;
        const name = med.name || '未知药品';
        const spec = med.specification ? `<div class="med-spec">${med.specification}</div>` : '';
        return `
            <div class="medicine-item" data-index="${index}">
                <div>
                    <div class="med-name">${name}</div>
                    ${spec}
                    <div class="med-price">¥${price.toFixed(2)}</div>
                </div>
                <button class="btn btn-sm btn-primary add-med-btn" data-index="${index}">➕</button>
            </div>
        `;
    }).join('');
    
    // 绑定点击事件
    elements.medicineList.querySelectorAll('.add-med-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(e.target.dataset.index);
            addMedicine(medicines[index]);
        });
    });
}

function addMedicine(med) {
    if (!med) return;
    const name = med.name || '未知药品';
    const price = med.price || 0;
    const existing = currentPrescription.find(m => m.name === name);
    if (existing) {
        existing.quantity++;
    } else {
        const medicine = { 
            name, 
            price, 
            quantity: 1,
            ...med
        };
        currentPrescription.push(medicine);
    }
    renderPrescriptionItems();
}

function renderPrescriptionItems() {
    if (currentPrescription.length === 0) {
        elements.prescriptionItems.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">💊</span>
                <p>请从左侧选择药品</p>
            </div>
        `;
        updatePrescriptionSummary();
        return;
    }
    
    elements.prescriptionItems.innerHTML = currentPrescription.map((med, i) => `
        <div class="prescription-item">
            <span>${med.name}</span>
            <span>x${med.quantity}</span>
            <span>¥${(med.price * med.quantity).toFixed(2)}</span>
            <button class="btn btn-sm btn-danger" onclick="removeMedicine(${i})">✕</button>
        </div>
    `).join('');
    
    updatePrescriptionSummary();
}

function removeMedicine(index) {
    currentPrescription.splice(index, 1);
    renderPrescriptionItems();
}

function updatePrescriptionSummary() {
    const total = currentPrescription.reduce((sum, m) => sum + m.price * m.quantity, 0);
    const count = currentPrescription.reduce((sum, m) => sum + m.quantity, 0);
    elements.totalMedicines.textContent = count;
    elements.totalPrice.textContent = '¥' + total.toFixed(2);
}

function searchMedicine() {
    const keyword = elements.medicineSearch.value.toLowerCase();
    let results = [];
    
    Object.values(medicineDatabase).forEach(category => {
        category.forEach(med => {
            if (med.name.toLowerCase().includes(keyword)) {
                results.push(med);
            }
        });
    });
    
    if (results.length > 0) {
        elements.medicineList.innerHTML = results.map(med => `
            <div class="medicine-item">
                <div class="med-name">${med.name}</div>
                <div class="med-price">¥${med.price.toFixed(2)}</div>
                <button class="btn btn-sm btn-primary" onclick="addMedicine('${med.name}', ${med.price})">➕</button>
            </div>
        `).join('');
    }
}

function savePrescription() {
    if (currentPrescription.length === 0) {
        alert('请先添加药品！');
        return;
    }
    
    const diagnosis = elements.diagnosisInput.value || '未填写诊断';
    const notes = elements.prescriptionNotes.value || '';
    const frequency = elements.dosageFrequency.value;
    const amount = elements.dosageAmount.value;
    const unit = elements.dosageUnit.value;
    const time = elements.dosageTime.value;
    const duration = elements.dosageDuration.value;
    
    let treatmentText = `【诊断】${diagnosis}\n\n【处方】\n`;
    currentPrescription.forEach(med => {
        treatmentText += `• ${med.name}${med.spec ? `(${med.spec})` : ''} ×${med.quantity} (¥${(med.price * med.quantity).toFixed(2)})\n`;
    });
    treatmentText += `\n【用法用量】每日${frequency}次，每次${amount}${unit}，${time}服用，疗程${duration}天。`;
    if (notes) {
        treatmentText += `\n【医嘱备注】${notes}`;
    }
    
    elements.mrDiagnosis.value = diagnosis;
    elements.mrTreatment.value = treatmentText;
    
    saveCurrentRecord();
    
    alert('处方已保存到病历！');
}

function endConsultation() {
    saveCurrentRecord();
    
    elements.chatMessages.innerHTML = `
        <div class="welcome-message">
            <div class="welcome-icon">🏥</div>
            <h2>欢迎使用医疗问诊模拟系统</h2>
            <p>点击右上角"新患者"按钮开始模拟问诊</p>
        </div>
    `;
    
    currentPatient = null;
    renderPatientInfo();
    
    currentPrescription = [];
    currentExaminations = [];
    renderPrescriptionItems();
    renderExaminationList();
    
    elements.diagnosisInput.value = '';
    elements.prescriptionNotes.value = '';
    elements.dosageFrequency.value = '3';
    elements.dosageAmount.value = '1';
    elements.dosageUnit.value = '片';
    elements.dosageTime.value = '饭前';
    elements.dosageDuration.value = '7';
    
    disableControls();
    
    elements.endConsultationBtn.disabled = true;
    
    alert('诊疗结束！病历已保存。');
}

function disableControls() {
    if (elements.chatInput) elements.chatInput.disabled = true;
    if (elements.sendBtn) elements.sendBtn.disabled = true;
    if (elements.addExamBtn) elements.addExamBtn.disabled = true;
    if (elements.savePrescriptionBtn) elements.savePrescriptionBtn.disabled = true;
}

function resetGame() {
    if (confirm('确定要重置吗？')) {
        location.reload();
    }
}

// 初始化
init();
