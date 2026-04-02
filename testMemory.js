import { runAgentWithMemory } from './src/agents/memoryAgent.js';

async function test() {
  const sessionId = 'user123';
  
  console.log('🧠 测试记忆功能\n');
  
  const r1 = await runAgentWithMemory('我叫王师傅', sessionId);
  console.log('第1轮:', r1);
  
  const r2 = await runAgentWithMemory('我叫什么名字？', sessionId);
  console.log('第2轮:', r2);
  
  const r3 = await runAgentWithMemory('现在几点了？', sessionId);
  console.log('第3轮:', r3);
}

test();