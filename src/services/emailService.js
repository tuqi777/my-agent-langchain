const { loggers } = require('winston');
const { runAgent }  = require('../agents/langchainAgent');

async function processEmail(email) {
  try {
    const email = await prisma.inboxEmail.findUnique({
      where: {
        id: emailId,
      },
    });
    if(!email) throw new Error(`邮件${emailId}不存在`);
    // 调用分类
    const classification = classification.classifyEmail(email);
    await prisma.inboxEmail.update({
      where: {
        id: emailId,
      },
      data: {
        category: classification.category,
        priority: classification.priority,
        confidence: classification.confidence,
      },
    });
    // 用langchain处理邮件
    const userInput = `
        邮件主题: ${email.subject}
        邮件内容: ${email.body}

        请根据用户需求处理.如果需要整理B站数据,请:
        1. 搜索用户
        2. 获取视频数据
        3.生成Excel文件
        4.告诉我结果
    `;
    const agentResponse = await runAgent(userInput);
    // 保存到发件箱
    const outbox = await prisma.outboxEmail.create({
      data: {
        accountId: email.accountId,
        originalEmailId: emailId,
        toEmail: email.fromEmail,
        subject: `Re: ${email.subject}`,
        body: agentResponse,
        generationType: 'langchain_agent',
        confidence: classification.confidence,
        status: 'pending'
      },
    });
    loggers.info(`邮件${emailId}处理完成`);
    return outbox;
  } catch (error) {
    loggers.error(`处理邮件${emailId}时出错: ${error.message}`);
    throw error;
  }
}