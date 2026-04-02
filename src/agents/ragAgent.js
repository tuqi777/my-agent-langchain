import { ChatOpenAI } from '@langchain/openai'
import { loadDocuments,ask, search } from '../tools/ragTool.js'
import config from '../config/index.js'

const model = new ChatOpenAI({
    model: config.ai.model,
    temperature: config.ai.temperature,
    apiKey: config.ai.apiKey,
    baseURL: config.ai.baseURL
})

await loadDocuments()

async function runRagAgent(input) {
  const docs = await search(input,3)
  const context = docs.map(doc=>doc.pageContent).join('\n')
  const result = await model.invoke([
      { role: 'system', content: `基于以下资料回答问题：\n${context}` },
      { role: 'user', content: input }
  ])
  return result.content
}

export {runRagAgent}