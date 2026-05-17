const axios = require('axios');
require('dotenv').config();

class LLMService {
  constructor() {
    this.apiKey = process.env.SILICONFLOW_API_KEY;
    this.apiUrl = process.env.SILICONFLOW_API_URL;
    this.model = process.env.SILICONFLOW_MODEL;
  }

  async chat(messages, temperature = 0.7, maxTokens = 1000) {
    // 检查 API 配置
    if (!this.apiKey || !this.apiUrl) {
      console.error('LLM API 未配置');
      return {
        success: false,
        error: 'API not configured'
      };
    }

    try {
      const response = await axios.post(
        this.apiUrl,
        {
          model: this.model,
          messages: messages,
          temperature: temperature,
          max_tokens: maxTokens,
          stream: false
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      if (response.data && response.data.choices && response.data.choices.length > 0) {
        return {
          success: true,
          content: response.data.choices[0].message.content,
          usage: response.data.usage
        };
      } else {
        return {
          success: false,
          error: 'Invalid response from API'
        };
      }
    } catch (error) {
      console.error('LLM API Error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 生成患者症状描述
  async generatePatientDescription(patientInfo, diseaseCase) {
    const systemPrompt = `你是一位正在看病的患者，根据提供的疾病信息，用第一人称描述你的症状。
要求：
1. 用口语化的中文回答
2. 描述简洁直接，只说事实
3. 不要一次性说出所有症状
4. 不带情绪，客观陈述
5. 回答简短，不超过2句话`;

    const userPrompt = `你的基本信息：
- 姓名：${patientInfo.name}
- 年龄：${patientInfo.age}岁
- 性别：${patientInfo.gender}

你的病情：
- 疾病：${diseaseCase.name}
- 症状：${diseaseCase.symptoms.join('、')}
- 持续时间：${Math.floor(Math.random() * 5) + 2}天

请用第一人称描述你来看病时的开场白，简单说明哪里不舒服。`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];

    const result = await this.chat(messages, 0.8, 200);
    return result.success ? result.content : this.getFallbackDescription(patientInfo, diseaseCase);
  }

  // 回答医生问诊
  async answerMedicalQuestion(question, patientInfo, diseaseCase, conversationHistory) {
    const systemPrompt = `你是一位正在看病的患者，根据提供的疾病信息回答医生的问题。
要求：
1. 用口语化的中文回答
2. 回答要基于病情，不编造信息
3. 无关问题可回答不清楚或没有
4. 不带情绪，直接回应
5. 回答简洁，一句话即可
6. 不要一次性说太多信息`;

    let historyContext = '';
    if (conversationHistory && conversationHistory.length > 0) {
      historyContext = '\n之前的对话：\n' + conversationHistory.slice(-4).map(h => 
        `${h.role === 'doctor' ? '医生' : '患者'}：${h.content}`
      ).join('\n');
    }

    const userPrompt = `你的基本信息：
- 姓名：${patientInfo.name}
- 年龄：${patientInfo.age}岁
- 性别：${patientInfo.gender}

你的病情：
- 疾病：${diseaseCase.name}
- 症状：${diseaseCase.symptoms.join('、')}
- 体格检查：${JSON.stringify(diseaseCase.physicalSigns)}
${historyContext}

医生现在问你："${question}"

请用第一人称回答医生的问题。`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];

    const result = await this.chat(messages, 0.7, 150);
    return result.success ? result.content : this.getFallbackAnswer(question, diseaseCase);
  }

  // 生成检查结果描述
  async generateExaminationDescription(examType, bodyPart, patientInfo, diseaseCase) {
    const systemPrompt = `你是一位医学影像科医生/检验科医生，需要为患者生成检查报告。
要求：
1. 使用专业的医学术语
2. 报告格式规范，包含检查所见和诊断意见
3. 根据患者的疾病情况生成合理的检查结果
4. 如果是血常规，需要包含具体的数值指标`;

    const userPrompt = `患者信息：
- 姓名：${patientInfo.name}
- 年龄：${patientInfo.age}岁
- 性别：${patientInfo.gender}

检查项目：${examType}
${bodyPart ? `检查部位：${bodyPart}` : ''}

患者实际病情：${diseaseCase.name}

请生成一份专业的检查报告。`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];

    const result = await this.chat(messages, 0.5, 500);
    return result.success ? result.content : null;
  }

  // 备用描述
  getFallbackDescription(patientInfo, diseaseCase) {
    const descriptions = [
      `医生您好，我是${patientInfo.name}，${patientInfo.age}岁。我最近${diseaseCase.symptoms.slice(0, 2).join('、')}，已经持续好几天了。`,
      `您好，我${patientInfo.age}岁，最近感觉${diseaseCase.symptoms[0]}，还有${diseaseCase.symptoms.slice(1, 3).join('、')}的情况。`,
      `医生，我最近身体不太舒服，主要是${diseaseCase.symptoms.join('、')}，想来看看是什么问题。`
    ];
    return descriptions[Math.floor(Math.random() * descriptions.length)];
  }

  // 备用回答
  getFallbackAnswer(question, diseaseCase) {
    const question_lower = question.toLowerCase();
    
    if (question_lower.includes('症状') || question_lower.includes('不舒服')) {
      return `我主要感觉${diseaseCase.symptoms.slice(0, 3).join('、')}。`;
    }
    if (question_lower.includes('多久') || question_lower.includes('几天')) {
      return `大概${Math.floor(Math.random() * 5) + 2}天了。`;
    }
    if (question_lower.includes('发烧') || question_lower.includes('体温')) {
      return diseaseCase.physicalSigns.temperature ? 
        `体温有点高，大概${diseaseCase.physicalSigns.temperature}度左右。` : 
        '体温正常。';
    }
    
    return '这个我不太清楚，主要就是刚才说的那些症状。';
  }
}

module.exports = new LLMService();
