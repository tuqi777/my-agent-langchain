import { runAgentWithMemory } from './src/agents/memoryAgent.js';

async function test() {
  const sessionId = 'test-user-001';
  
  console.log('='.repeat(50));
  console.log('🧪 测试1: 会话记忆');
  console.log('='.repeat(50));
  
  const r1 = await runAgentWithMemory('我叫王师傅', sessionId);
  console.log('用户: 我叫王师傅');
  console.log('AI:', r1);
  
  const r2 = await runAgentWithMemory('我叫什么名字？', sessionId);
  console.log('用户: 我叫什么名字？');
  console.log('AI:', r2);
  
  console.log('\n' + '='.repeat(50));
  console.log('🔧 测试2: 工具调用');
  console.log('='.repeat(50));
  
  const r3 = await runAgentWithMemory('现在几点了？', sessionId);
  console.log('用户: 现在几点了？');
  console.log('AI:', r3);
  
  const r4 = await runAgentWithMemory('帮我搜一下B站用户"王师傅"', sessionId);
  console.log('用户: 帮我搜一下B站用户"王师傅"');
  console.log('AI:', r4);
  
  console.log('\n' + '='.repeat(50));
  console.log('📚 测试3: RAG 检索（需要 knowledge 目录有文档）');
  console.log('='.repeat(50));
  
  const r5 = await runAgentWithMemory('UID是多少？', sessionId);
  console.log('用户: UID是多少？');
  console.log('AI:', r5);
  
  console.log('\n' + '='.repeat(50));
  console.log('✅ 测试完成');
  console.log('='.repeat(50));
}

test().catch(console.error);