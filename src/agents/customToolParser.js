// src/agents/customToolParser.js
import { BaseOutputParser } from '@langchain/core/output_parsers';

export class CustomToolCallingOutputParser extends BaseOutputParser {
  constructor() {
    super();
  }

  async parse(result) {
    const content = result.content;
    
    // 尝试从 content 中提取工具调用信息
    try {
      // 如果模型返回了 tool_calls 数组（但 name 为空）
      if (result.tool_calls && result.tool_calls.length > 0) {
        const toolCall = result.tool_calls[0];
        
        // 从 arguments 中推断工具名
        const args = JSON.parse(toolCall.args || toolCall.arguments || '{}');
        
        // 根据参数特征推断工具名
        let toolName = '';
        if (args.userName || args.uid) {
          toolName = 'search_user';
        } else if (args.videos) {
          toolName = 'generate_excel';
        } else if (Object.keys(args).length === 0) {
          toolName = 'get_current_time';
        }
        
        if (toolName) {
          return {
            tool: toolName,
            toolInput: args,
            log: `Invoking "${toolName}" with ${JSON.stringify(args)}`
          };
        }
      }
      
      // 尝试解析为 JSON（我们自己定义的格式）
      try {
        const parsed = JSON.parse(content);
        if (parsed.tool) {
          return {
            tool: parsed.tool,
            toolInput: parsed.arguments || {},
            log: `Invoking "${parsed.tool}" with ${JSON.stringify(parsed.arguments)}`
          };
        }
      } catch (e) {
        // 不是 JSON
      }
      
      // 没有工具调用，返回普通文本
      return { output: content, log: content };
      
    } catch (e) {
      return { output: content, log: content };
    }
  }

  getFormatInstructions() {
    return `当需要调用工具时，返回格式必须是：
{"tool": "工具名", "arguments": {...}}

可用工具：
- search_user: 参数 {"userName": "用户名"}
- get_videos: 参数 {"uid": 用户UID}
- generate_excel: 参数 {"videos": 视频数组}
- get_current_time: 参数 {}`;
  }
}