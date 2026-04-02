import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import dotenv from 'dotenv';
import { runAgentWithMemory } from './src/agents/memoryAgent.js';
import config from'./src/config/index.js'
import logger from'./src/tools/logger.js'
import { runAgent } from'./src/agents/langchainAgent.js'
import { PrismaClient } from'@prisma/client'

const prisma = new PrismaClient();
const app = express();
const PORT = config.server.port;

app.use(cors());
app.use(express.json());

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 手动处理邮件的 API（调用 LangChain Agent）
app.post('/api/email/process/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // 获取邮件
    // const email = await prisma.inboxEmail.findUnique({
    //   where: { id }
    // });
    
    // if (!email) {
    //   return res.status(404).json({ error: '邮件不存在' });
    // }
    
    // 🚀 用 LangChain Agent 处理
    // const userInput = `
    //   邮件主题：${email.subject}
    //   邮件内容：${email.body}
      
    //   请根据用户需求处理。如果需要整理B站数据，请：
    //   1. 搜索用户
    //   2. 获取视频数据
    //   3. 生成Excel文件
    //   4. 告诉我结果
    // `;
    const userInput = req.body.input || '现在几点了？';
    const agentResponse = await runAgent(userInput);
    
    // 保存到发件箱
    // const outbox = await prisma.outboxEmail.create({
    //   data: {
    //     accountId: email.accountId,
    //     originalEmailId: email.id,
    //     toEmail: email.fromEmail,
    //     subject: `Re: ${email.subject}`,
    //     body: agentResponse,
    //     generationType: 'langchain_agent',
    //     status: 'pending'
    //   }
    // });
    
    res.json({
      success: true,
      //   outboxId: outbox.id,
      input: userInput,
      response: agentResponse
    });
    
  } catch (error) {
    logger.error('处理失败:', error);
    res.status(500).json({ error: error.message });
  }
});

// 定时任务：检查新邮件并用 LangChain Agent 处理
// cron.schedule('*/1 * * * *', async () => {
//   logger.info('开始定时检查邮件');
//   try {
//     const emailService = require('./src/services/emailService');
//     const newEmails = await emailService.checkNewEmails(10);
    
//     for (const email of newEmails) {
//       // 调用新的 LangChain 处理接口
//       await fetch(`http://localhost:3000/api/email/process/${email.id}`, {
//         method: 'POST'
//       });
//     }
//   } catch (err) {
//     logger.error('定时任务失败:', err);
//   }
// });

// 发送待处理邮件
app.post('/api/email/send-pending', async (req, res) => {
  try {
    const emailService = require('./src/services/emailService');
    const pending = await prisma.outboxEmail.findMany({
      where: { status: 'pending' }
    });
    
    const results = [];
    for (const outbox of pending) {
      const result = await emailService.sendEmail(outbox.id);
      results.push(result);
    }
    
    res.json({ success: true, sent: results.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// 对话接口
app.post('/chat', async (req, res) => {
  try {
    const { message, sessionId = 'default' } = req.body;
    const result = await runAgentWithMemory(message, sessionId);
    res.json({ success: true, result, sessionId });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
app.listen(PORT, () => {
  logger.info(`🤖 LangChain Agent 服务运行在 http://localhost:${PORT}`);
});