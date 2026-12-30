# DeepSeek 用量看板 · DeepSeek Usage Dashboard

[中文](#中文) · [English](#english)

在 DeepSeek Harness（DSH）侧栏查看余额、今日全模型 Token 和预估消费。

See your DeepSeek balance, today's tokens across all models and estimated spend in the DSH sidebar.

![侧栏用量卡片，使用模拟数据 / Sidebar card with sample data](docs/usage-card.png)

## 中文

### 安装

插件声明兼容 DSH `>=0.3.0-rc.3 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`。

DSH 从 0.4.0-alpha.1 起的 0.4 预览版和正式版均在范围内。已用 0.4.0-rc.1 的加载器验证版本判断，后续版本仍需留意宿主接口变化。升级插件后请等任务结束，再完全退出并重启 DSH。

在终端执行以下命令，或使用桌面端的插件安装入口。

```sh
dsh plugin add https://github.com/zhanghuafenggit/dsh-deepseek-usage/releases/download/v1.0.3/dsh-deepseek-usage-1.0.3.tgz
```

桌面端可下载 [v1.0.3 安装包](https://github.com/zhanghuafenggit/dsh-deepseek-usage/releases/download/v1.0.3/dsh-deepseek-usage-1.0.3.tgz)，解压后从本地目录安装，选择含 `package.json` 的 `package` 目录。无需在插件目录填写密钥。

### 如何看这张卡片

- **DeepSeek 余额**显示一个币种的钱包余额。点「详情」可看余额来源。查询失败时，仍可查看本地用量。
- **今日全模型 Token**按北京时间从零点起统计 DSH 已保存会话中各渠道上报的未缓存输入、缓存读取、缓存写入和输出。其他应用的用量不会计入。
- **今日消费 ≈** 是人民币估算值。即使经其他渠道调用，只要模型名匹配内置的 DeepSeek Flash 或 Pro 档位，也会按相应价格估算。未匹配的模型只计 Token，点「详情」可看未计价数量。实际费用以各渠道账单为准。

页面可见时每 20 秒刷新，切回页面或窗口时也会刷新。点击 ↻ 可手动刷新。收起侧栏后，悬停在 ¥ 上可查看摘要，点击即可刷新。

### 隐私与权限

- DSH 宿主端先从凭据服务读取 `DEEPSEEK_API_KEY`，缺失时读取同名环境变量。查询余额时通过 Bearer 请求头把该密钥发送至 `https://api.deepseek.com/user/balance`。无密钥或请求失败时，尝试通过 DSH 已登录的 DeepSeek 账号服务查询余额。
- 插件通过 `sessionPersistence` 只读打开本机会话日志，在宿主端计算用量。余额请求不附带会话内容。插件不写入密钥、会话或配置文件，也不发送遥测。
- 侧栏通过同源 `GET /dsh-deepseek-usage/summary` 读取余额、渠道和模型名、用量、费用及状态。接口要求 DSH 宿主鉴权，仅接受 GET 请求。共享宿主时请留意哪些人能查看这些信息。

### 统计限制

会话用量按上报时间归日，排除分叉继承的历史，计入上下文压缩摘要。同一次请求多次上报用量时取最后一次。请求结束后在同一步重发，两次用量分别计入，包含上下文压缩后自动重发的情况。日志缺失、尚未落盘或读取失败会影响结果，读取失败时可能沿用当天缓存。

[内置价格表](usage-core.js)不会自动同步[官方价目](https://api-docs.deepseek.com/zh-cn/quick_start/pricing)。模型名含 `deepseek` 且含 `v4-pro`、`v4pro` 或 `reasoner` 时按 Pro 档估算，否则含 `deepseek` 和 `flash` 时按 Flash 档估算。缓存写入按未命中计价。插件以步骤开始时间近似请求时间，缺失时用上报时间。北京时间周一至周五 09:00–12:00、14:00–18:00 为高峰，排除内置的 2026 年节假日。其他年份未维护节假日例外。

## English

### Installation

The plugin declares support for DSH `>=0.3.0-rc.3 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`.

The range includes 0.4 prereleases from 0.4.0-alpha.1 and stable 0.4 releases. The version check was verified with the 0.4.0-rc.1 loader. Later releases may change host APIs. After upgrading, wait for active tasks to finish, then quit and restart DSH.

Run this command in a terminal.

```sh
dsh plugin add https://github.com/zhanghuafenggit/dsh-deepseek-usage/releases/download/v1.0.3/dsh-deepseek-usage-1.0.3.tgz
```

On Desktop, you can also download the [v1.0.3 package](https://github.com/zhanghuafenggit/dsh-deepseek-usage/releases/download/v1.0.3/dsh-deepseek-usage-1.0.3.tgz), extract it and select the `package` folder containing `package.json` in the local plugin installer. Keep API keys out of the plugin directory.

### Reading the card

- **DeepSeek balance** shows one currency at a time. Open **Details** to see the source. Local usage remains available if the balance lookup fails.
- **Tokens today · all** counts uncached input, cache reads, cache writes and output reported by all providers in persisted DSH sessions since midnight in Beijing (UTC+8). Usage from other apps is excluded.
- **Spent today ≈** estimates CNY costs for recognized DeepSeek Flash and Pro models across providers. Other models count toward tokens only. **Details** shows any unpriced tokens. Check each provider's bill for actual charges.

The visible page refreshes every 20 seconds and when it regains visibility or focus. Click ↻ to refresh manually. With the sidebar collapsed, hover over ¥ for a summary or click it to refresh.

### Privacy and access

The host reads `DEEPSEEK_API_KEY` from DSH credentials, falling back to the environment variable of the same name. It sends the key as a Bearer token to `https://api.deepseek.com/user/balance`. If the key is missing or the request fails, the plugin tries the signed-in DeepSeek account service in DSH.

The host opens local session logs read-only via `sessionPersistence` and computes usage locally. Balance requests exclude session content. The plugin does not write keys, sessions or configuration files or send telemetry.

The sidebar reads balance, provider and model names, usage, costs and status from the same-origin endpoint `GET /dsh-deepseek-usage/summary`. The route requires DSH authentication and accepts GET only. On shared hosts, check who can view this information.

### Limitations

Usage follows the reporting date. The plugin skips inherited fork history and includes compaction summaries. The latest usage sample replaces earlier samples for the same request. A resend after a finished attempt counts separately, including a resend after context compaction. Missing, pending or unreadable logs can affect totals. A failed read may reuse the last successful summary for that day.

The [built-in rates](usage-core.js) do not automatically track [official pricing](https://api-docs.deepseek.com/quick_start/pricing). Model names must contain `deepseek`. Names containing `v4-pro`, `v4pro` or `reasoner` use the Pro tier, followed by the Flash tier for names containing `flash`. Cache writes count as misses. The plugin approximates request time using step start or, if unavailable, the report time. Peak hours are 09:00–12:00 and 14:00–18:00 Beijing time on weekdays, excluding built-in holidays for 2026 only.

## 离线测试 · Offline tests

在源码仓库运行，使用模拟事件，无需凭据或联网。

Run from the source checkout with synthetic events. No credentials or network required.

```sh
node --test
```

[MIT](LICENSE)
