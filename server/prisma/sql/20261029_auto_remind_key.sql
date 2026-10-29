-- 自动报工提醒去重：同一提醒日期、同一接收人只能抢占一次发送资格。
-- 部署代码前执行；现有记录的 auto_remind_key 为 NULL，不影响历史数据。
ALTER TABLE `message_log`
  ADD COLUMN `auto_remind_key` VARCHAR(128) NULL,
  ADD UNIQUE KEY `message_log_auto_remind_key_key` (`auto_remind_key`);
