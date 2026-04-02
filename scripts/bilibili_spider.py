#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import asyncio
import json
import sys
import time
from typing import Dict, List, Optional

from bilibili_api import sync
from bilibili_api.user import User
from bilibili_api import search

class BilibiliSpider:
    """B站爬虫，支持搜索用户和获取视频"""
    
    async def search_user_async(self, keyword: str) -> Optional[Dict]:
        try:
            print(f"正在搜索用户: {keyword}", file=sys.stderr)
            result = await search.search_by_type(
                keyword=keyword,
                search_type=search.SearchObjectType.USER,
                page=1,
                page_size=10
            )
            
            if not result or not result.get('result'):
                print("未找到用户", file=sys.stderr)
                return None
            
            users = result['result']
            print(f"找到 {len(users)} 个相关用户", file=sys.stderr)
            
            for u in users:
                user_name = u.get('uname')
                user_id = u.get('mid')
                if user_name == keyword:
                    print(f"精确匹配: {user_name} (UID: {user_id})", file=sys.stderr)
                    return {
                        'uid': user_id,
                        'name': user_name,
                        'videos': u.get('videos', 0)
                    }
            
            if users:
                first = users[0]
                user_name = first.get('uname')
                user_id = first.get('mid')
                print(f"返回第一个结果: {user_name} (UID: {user_id})", file=sys.stderr)
                return {
                    'uid': user_id,
                    'name': user_name,
                    'videos': first.get('videos', 0)
                }
            
            return None
        except Exception as e:
            print(f"搜索用户失败: {e}", file=sys.stderr)
            return None
    
    def search_user(self, keyword: str) -> Optional[Dict]:
        try:
            return sync(self.search_user_async(keyword))
        except Exception as e:
            print(f"同步调用失败: {e}", file=sys.stderr)
            return None
    
    async def get_videos_async(self, uid: int, count: int = 0) -> List[Dict]:
        """使用 bilibili_api 库获取视频列表"""
        try:
            from bilibili_api import network
            import random
            
            # 设置更真实的请求头
            network.set_header('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36')
            network.set_header('Referer', f'https://space.bilibili.com/{uid}/video')
            u = User(uid)
            videos = []
            page = 1
            page_size = 20
            
            while True:
                print(f"获取第 {page} 页视频...", file=sys.stderr)
                # 增加随机延迟
                await asyncio.sleep(random.uniform(1, 3))
                # 👇 关键：用库的方法，不是 requests
                try:
                    video_list = await u.get_videos(pn=page, ps=page_size)
                except Exception as e:
                    print(f"请求失败: {e}", file=sys.stderr)
                    break
                
                if not video_list or not video_list.get('list'):
                    break
                    
                items = video_list['list']['vlist']
                if not items:
                    break
                    
                for v in items:
                    videos.append({
                        'bvid': v.get('bvid'),
                        'title': v.get('title'),
                        'created': self._format_date(v.get('created', 0)),
                        'views': v.get('play', 0),
                        'likes': v.get('likes', 0),
                        'favorites': v.get('favorites', 0),
                        'coins': v.get('coins', 0),
                        'danmaku': v.get('danmaku', 0),
                        'duration': self._format_duration(v.get('length', 0)),
                        'category': self._get_category(v.get('typeid', 0))
                    })
                
                print(f"第 {page} 页获取到 {len(items)} 条视频", file=sys.stderr)
                
                if len(items) < page_size:
                    break
                page += 1
                await asyncio.sleep(1)
            
            print(f"共获取 {len(videos)} 条视频", file=sys.stderr)
            
            if count > 0 and count < len(videos):
                videos = videos[:count]
            
            return videos
        except Exception as e:
            print(f"获取视频列表失败: {e}", file=sys.stderr)
            return []
    
    def get_videos(self, uid: int, count: int = 0) -> List[Dict]:
        return sync(self.get_videos_async(uid, count))
    
    def _format_date(self, timestamp: int) -> str:
        import time
        return time.strftime('%Y-%m-%d', time.localtime(timestamp))
    
    def _format_duration(self, seconds) -> str:
        try:
            seconds = int(seconds)
            mins = seconds // 60
            secs = seconds % 60
            return f"{mins}:{secs:02d}"
        except (ValueError, TypeError):
            return str(seconds)
    
    def _get_category(self, typeid: int) -> str:
        categories = {
            1: '动画', 3: '音乐', 4: '游戏', 5: '娱乐',
            36: '科技', 119: '鬼畜', 155: '生活', 160: '时尚',
            181: '影视', 177: '纪录片', 23: '电影', 11: '电视剧', 188: '知识'
        }
        return categories.get(typeid, '其他')


def main():
    import argparse
    
    parser = argparse.ArgumentParser()
    parser.add_argument('--action', required=True, choices=['search', 'videos'])
    parser.add_argument('--keyword')
    parser.add_argument('--uid', type=int)
    parser.add_argument('--count', type=int, default=0)
    
    args = parser.parse_args()
    spider = BilibiliSpider()
    
    if args.action == 'search':
        if not args.keyword:
            print(json.dumps({'error': '需要 keyword 参数'}))
            return
        result = spider.search_user(args.keyword)
        if result:
            print(json.dumps(result, ensure_ascii=False))
        else:
            print(json.dumps({'error': '用户不存在'}))
    
    elif args.action == 'videos':
        if not args.uid:
            print(json.dumps({'error': '需要 uid 参数'}))
            return
        videos = spider.get_videos(args.uid, args.count)
        print(json.dumps(videos, ensure_ascii=False))


if __name__ == '__main__':
    main()