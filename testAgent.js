import { runAgent } from './src/agents/langchainAgent.js'

async function test() {
  // console.log('🤖 测试1: 现在几点了？');
  // const result1 = await runAgent('现在几点了？');
  // console.log('回答:', result1);
  // console.log('---\n');
  
  // console.log('🤖 测试2: 搜索B站用户王师傅');
  // const result2 = await runAgent('帮我搜一下B站用户"王师傅"');
  // console.log('回答:', result2);

  console.log('\n🤖 测试3: 获取用户视频');
  const result3 = await runAgent('获取王师傅的视频数据，只要5条');
  console.log('回答:', result3);
}

test().catch(console.error);