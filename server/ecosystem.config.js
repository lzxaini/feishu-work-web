/*
 * @Author: lzx 1245634367@qq.com
 * @Date: 2026-11-08 15:20:55
 * @LastEditors: lzx 1245634367@qq.com
 * @LastEditTime: 2026-11-08 15:20:57
 * @FilePath: \feishu-work\server\ecosystem.config.js
 * @Description: Fuck Bug
 * 微信：lizx2066
 */
/**
 * PM2 生产进程配置
 *
 * 使用方式（在 server 目录下执行）：
 *   pm2 start ecosystem.config.js
 *   pm2 save && pm2 startup
 * 更新代码后：
 *   npm run build && pm2 restart ecosystem.config.js --update-env
 */
module.exports = {
  apps: [
    {
      name: 'feishu-work-server',
      // cwd 必须是 server 目录：ConfigModule 默认读取 process.cwd()/.env
      cwd: __dirname,
      script: 'dist/main.js',
      // 必须单实例：@nestjs/schedule 定时任务（审批对账/报工提醒/通讯录同步）多实例会重复执行
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
      },
      time: true,
    },
  ],
};
