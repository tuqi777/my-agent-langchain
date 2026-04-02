import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { OpenAIEmbeddings } from '@langchain/openai';
import { Document } from '@langchain/core/documents';
import config from '../config/index.js';
import fs from 'fs';
import path from 'path';
import { error } from 'console';
import { ChatOpenAI } from '@langchain/openai';
import { fileURLToPath } from 'url';

const model = new ChatOpenAI({
    apiKey: config.ai.apiKey,
    configuration: { baseURL: config.ai.baseURL },
    modelName: config.ai.model,
  });

// 初始化嵌入模型（用阿里云百炼）
const embeddings = new OpenAIEmbeddings({
    apiKey: config.ai.apiKey,
    configuration: { baseURL: config.ai.baseURL },
    model: 'text-embedding-v2'
  });

  let vectorStore = null;

  // 加载文档并创建向量库
  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  async function loadDocuments(){
    const docsDir = path.join(__dirname,'../../knowledge')
    const documents = []
    const files = fs.readdirSync(docsDir)

    for (const file of files) {
        const content = fs.readFileSync(path.join(docsDir,file),'utf-8')
        documents.push(new Document({
            pageContent:content,
            metadata: {source:file}
        }))
    }
    //   分割文档
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize :500,
        chunkOverlap:50
    })
    const splits = await splitter.splitDocuments(documents)
    // 创建向量存储
    vectorStore = await MemoryVectorStore.fromDocuments(splits,embeddings)
    console.log(`✅ 已加载 ${splits.length} 个文档块`);
    return vectorStore
  }

//  检索相关文档
async function search(query,k=3){
    if(!vectorStore){
        throw new error('请先加载文档')
    }
    const results = await vectorStore.similaritySearch(query,k)
    return results
}

// RAG 问答
async function ask (question) {
    if(!vectorStore){
        return '请先加载文档库'
    }
    const docs = await search(question,3)
    const context = docs.map(doc=>doc.pageContent).join('\n\n')

    const res = await model.invoke([
        { role: 'system', content: `基于以下资料回答问题：\n${context}` },
        { role: 'user', content: question }
    ])
    return res.content
}

export { loadDocuments, search, ask };