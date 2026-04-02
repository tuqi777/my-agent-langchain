import { DynamicStructuredTool }  from'@langchain/core/tools'
import { z }  from'zod'
import bilibiliAPI  from'./bilibiliAPI.js'
import ExcelJS  from'exceljs';
import fs  from'fs';
import path  from'path';

// 搜索用户工具
export const searchUserTool = new DynamicStructuredTool ({
  name : 'search_user',
  description : '用于搜索Bilibili用户，返回用户信息(包括UID,视频数,粉丝数),当用户询问某个UP主时,使用此工具。',
  schema : z.object({
    keyword: z.string().describe('用户名,如王师傅和小毛毛',),
  }),

  func : async ({keyword}) => {
    console.log('搜索用户名:', keyword);
    const userInfo = await bilibiliAPI.searchUser(keyword)
    if (!userInfo) {
      return `{sunccess: false, message: 未找到该用户${keyword}}`
    }
    return JSON.stringify({
        success: true,
        uid: userInfo.uid,
        name: userInfo.name,
        fans: userInfo.fans,
        videos: userInfo.videos,
    })
  }
})
// 获取视频工具
export const getVideosTool = new DynamicStructuredTool ({
  name : 'get_videos',
  description : '用于获取Bilibili视频信息，返回视频信息(包括视频ID,标题,播放数,弹幕数,收藏数,点赞数,投币数,分享数,时长,发布时间,UP主ID,UP主名称,UP主粉丝数,UP主视频数)',
  schema : z.object({
    uid: z.number().describe('用户UID，如452606628'),
    count: z.number().optional().describe('获取数量，默认10条')
  }),
  func : async ({uid,count}) => {
    const videos = await bilibiliAPI.getAllVideos(uid,count)
    if (!videos.length) {
      return '{sunccess: false, message: `未找到该视频${videoId}`}'
    }
    return JSON.stringify({
      success: true,
      count: videos.length,
      videos:videos.map((video, index) => ({
        '序号': index + 1,
        'BV号': video.bvid,
        '视频标题': video.title,
        '发布日期': video.created,
        '播放量': video.views,
        '点赞量': video.likes,
        '收藏量': video.favorites,
        '投币量': video.coins,
        '弹幕数': video.danmaku,
        '视频时长': video.duration,
        '视频链接': `https://www.bilibili.com/video/${video.bvid}`,
        '分区': video.category
      }))
    })
  }
})
// 生成excel工具
export const generateExcelTool = new DynamicStructuredTool ({
  name : 'generate_excel',
  description : '用于生成Excel文件，返回Excel文件路径',
  schema : z.object({
    data: z.string().describe('数据,如[{"name": "王师傅和小毛毛", "fans": 1000}]')
  }),
  func : async ({videos,fileName}) => {
    if(videos.length>0){
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('视频列表');
        // 设置列（从第一行数据提取字段名）
        const headers = Object.keys(rows[0]);
        worksheet.columns = headers.map(key => ({
          header: key,
          key: key,
          width: 15
        }));
        // 添加数据
        videos.forEach(row => {
            worksheet.addRow(row);
        });
        // 设置链接列为可点击超链接
        const linkColumnIndex = headers.findIndex(h => h.indexOf('链接') >-1 );
        if (linkColumnIndex !== -1) {
          for (let i = 2; i <= worksheet.rowCount; i++) {
            const cell = worksheet.getCell(i, linkColumnIndex + 1);
            if (cell.value && typeof cell.value === 'string' && cell.value.startsWith('http')) {
              cell.value = { text: cell.value, hyperlink: cell.value };
              cell.style = { font: { color: { argb: 'FF0000FF' }, underline: true } };
            }
          }
        }
        // 添加表头样式
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF4F81BD' }
        };
        // 保存文件
        await workbook.xlsx.writeFile(filePath);
        console.log('✅ Excel 文件生成成功:', filePath);
        return filePath;
    }
  }
})
// 时间工具
export const getCurrentTimeTool  = new DynamicStructuredTool ({
  name : 'get_current_time',
  description : '用于获取当前时间，返回当前时间',
  schema : z.object({
    time: z.string().describe('当前时间')
  }),
  func : async () => {
    const now = new Date();
    return JSON.stringify({
      date: now.toLocaleDateString('zh-CN'),
      time: now.toLocaleTimeString('zh-CN')
    });
  }
})
