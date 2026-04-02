import { ChatOpenAI } from '@langchain/openai';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { RunnableWithMessageHistory } from '@langchain/core/runnables';
import { ChatMessageHistory } from '@langchain/community/stores/message/in_memory';
import config from '../config/index.js';
import { searchUserTool, getCurrentTimeTool } from '../tools/langchainTools.js';
const model = new ChatOpenAI({
    apiKey: config.ai.apiKey,
    configuration: { baseURL: config.ai.baseURL },
    modelName: config.ai.model,
  });
const tools = [searchUserTool, getCurrentTimeTool];

// 存储会话历史
const sessionHistories = new Map();

// 获取或创建会话历史
function getSessionHistory(sessionId) {
    if (!sessionHistories.has(sessionId)) {
      sessionHistories.set(sessionId, new ChatMessageHistory());
    }
    return sessionHistories.get(sessionId);
  }
// 提示词模板
const prompt = ChatPromptTemplate.fromMessages([
    ['system', `你是一个智能助手，可以调用工具。
  当前时间：{time}
  {history}`],
    ['human', '{input}'],
    ['placeholder', '{agent_scratchpad}']
  ]);
// 简化的 Agent（带记忆）
async function runAgentWithMemory(input, sessionId = 'default') {
    const history = getSessionHistory(sessionId);
    const messages = await history.getMessages();
    
    // 构建上下文
    let context = '';
    for (const msg of messages) {
      const role = msg._getType() === 'human' ? '用户' : '助手';
      context += `${role}: ${msg.content}\n`;
    }
    
    const now = new Date();
    const response = await model.invoke([
      { role: 'system', content: `你是一个智能助手，可以调用工具。当前时间：${now.toLocaleString()}` },
      { role: 'user', content: `对话历史：\n${context}\n用户新问题：${input}` }
    ]);
    
    // 保存到历史
    await history.addUserMessage(input);
    await history.addAIChatMessage(response.content);
    
    return response.content;
  }
  
  export { runAgentWithMemory };






