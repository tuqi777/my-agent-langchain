import { runRagAgent } from './src/agents/ragAgent.js';

const result = await runRagAgent('王师傅和小毛毛的UID是多少？');
console.log(result);