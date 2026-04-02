import fs from 'fs';
import OpenAI from 'openai';
import config from './src/config/index.js';

const openai = new OpenAI({
  apiKey: config.ai.apiKey,
  baseURL: config.ai.baseURL
});

// 加载知识库
const knowledgeDir = './knowledge';
const chunks = [];

const files = fs.readdirSync(knowledgeDir);
for (const file of files) {
  const content = fs.readFileSync(`${knowledgeDir}/${file}`, 'utf-8');
  for (let i = 0; i < content.length; i += 500) {
    chunks.push(content.slice(i, i + 500));
  }
}
console.log(`📚 共 ${chunks.length} 个文档块`);

// 简单的关键词检索
function search(query, chunks, topK = 2) {
  const keywords = query.split('');
  const results = chunks.map(chunk => {
    let score = 0;
    keywords.forEach(k => { if (chunk.includes(k)) score++; });
    return { chunk, score };
  });
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, topK);
}

async function ask(question) {
  const relevant = search(question, chunks);
  const context = relevant.map(r => r.chunk).join('\n\n');
  
  const response = await openai.chat.completions.create({
    model: config.ai.model,
    messages: [
      { role: 'system', content: `基于以下资料回答：\n${context}` },
      { role: 'user', content: question }
    ]
  });
  
  return response.choices[0].message.content;
}

const result = await ask('王师傅和小毛毛的UID是多少？');
console.log('回答:', result);