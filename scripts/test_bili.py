import asyncio
from bilibili_api import user, sync

async def main():
    # 尝试获取用户信息，而不是直接获取视频列表
    u = user.User(402574665)
    info = await u.get_user_info()
    print(info)

if __name__ == '__main__':
    sync(main())