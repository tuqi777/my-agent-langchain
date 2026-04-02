// src/agents/simpleAgent.js
import { ChatOpenAI } from '@langchain/openai';
import config from '../config/index.js';
import { searchUserTool, getVideosTool, generateExcelTool, getCurrentTimeTool } from '../tools/langchainTools.js';

const toolsMap = {
  search_user: searchUserTool,
  get_videos: getVideosTool,
  generate_excel: generateExcelTool,
  get_current_time: getCurrentTimeTool
};

const toolsList = [searchUserTool, getVideosTool, generateExcelTool, getCurrentTimeTool];

const model = new ChatOpenAI({
  apiKey: config.ai.apiKey,
  configuration: { baseURL: config.ai.baseURL },
  modelName: config.ai.model,
  temperature: 0.7
});

async function runAgent(input) {
  const messages = [
    { role: 'system', content: `当前日期：${new Date().toLocaleDateString('zh-CN')}
你是一个智能助手。可用工具：
${toolsList.map(t => `- ${t.name}: ${t.description}`).join('\n')}

当需要调用工具时，返回 JSON：{"tool": "工具名", "arguments": {...}}
不需要工具时，直接返回回答。` },
    { role: 'user', content: input }
  ];

  let iterations = 0;
  let finalAnswer = '';

  while (iterations < 5) {
    iterations++;
    const response = await model.invoke(messages);
    const content = response.content;
    messages.push(response);

    // 尝试解析 JSON
    try {
      const parsed = JSON.parse(content);
        console.log('解析到的工具调用:', parsed);
        if (parsed.tool && toolsMap[parsed.tool]) {
            let args = parsed.arguments || {};
      
            // 参数名映射：把 AI 可能用的参数名统一转换成工具期望的
            const paramMap = {
                'username': 'keyword',
                'userName': 'keyword',
                'keyword': 'keyword',
                'uid': 'uid',
                'count': 'count'
            };
            const mappedArgs = {};
            for (const [key, value] of Object.entries(args)) {
                const mappedKey = paramMap[key] || key;
                mappedArgs[mappedKey] = value;
            }
            console.log(`🔧 调用工具: ${parsed.tool}`,mappedArgs);
        const result = await toolsMap[parsed.tool].func(parsed.arguments || {});
        messages.push({
          role: 'user',
          content: `工具返回：${result}`
        });
        continue;
      }
    } catch (e) {
      // 不是 JSON
    }

    finalAnswer = content;
    break;
  }

  return finalAnswer || '处理超时';
}

export { runAgent };