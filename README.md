# DeepSeek 用量看板

![DeepSeek 用量看板在左侧栏底部的预览](docs/usage-card.png)

DeepSeek Harness（DSH）插件：在左侧栏底部、账号菜单上方显示一块紧凑的用量卡片，常驻当前页面。

上图仅使用示例数据。

## 安装

下载源码并解压，在 DSH 的插件安装入口选择包含 package.json 的插件目录。也可以填写仓库地址 `https://github.com/zhanghuafenggit/dsh-deepseek-usage`。插件复用 DSH 的凭据，请勿把密钥写入插件目录。

## 显示内容

- **DeepSeek 余额**：当前 DeepSeek 账户余额（人民币/美元）。
- **今日 Token**：北京时间今天 0 点起，DSH 客户端全部 provider 的已上报 token 合计（包括自己配置的 provider，不只 DeepSeek 官方）。
- **今日消费**：按 DeepSeek 官方峰谷价估算的今日用量参考成本，前面带约等号（≈）。官方价目按模型名应用到 DeepSeek 系模型（包括自配 provider 里的 DeepSeek 模型）；其他模型只计入 Token。
- 右下角显示更新时间；右上角 ↻ 按钮可手动刷新；「详情」按钮可打开统计口径与费用说明（键盘可操作，Esc 关闭）。

数字每 20 秒自动刷新，切回页面/窗口时也会刷新。收起左侧栏时会变成一个 `¥` 小按钮，悬停可看摘要，点击刷新。

## 数据口径

- **余额**：优先用 DSH 凭据里的 `DEEPSEEK_API_KEY` 请求 DeepSeek 官方余额接口；没有可用的 Key 或请求失败时，回退到已登录的 DeepSeek 账号（`ctx.deepseekAccount.getBalance`）。只返回展示所需的总额与币种，不记录、不显示凭据。
- **今日 Token**：通过 `ctx.sessionPersistence` 读取本机持久化的全部会话日志（DSH 客户端口径），汇总所有 provider 的模型用量；不限于 `deepseek-official` / `deepseek-account`。包含未缓存输入、缓存读取、缓存写入、输出；会排除 fork 继承的历史（`inheritedEventCount`），按 (turn, step) 的替换语义累计，并计入 `compaction/summary` 的用量。摘要里另有 `deepseekUsage` 单独保留 DeepSeek 两个 provider 的小计，供提示详情使用。
- **今日消费**：按 DeepSeek 官方公开价（2026-12-18 核对）分别用 **空闲时段** 和 **高峰时段** 单价乘 token 数（按模型名匹配 DeepSeek 系模型，provider 不限）：
  - `deepseek-flash`（含旧名）：缓存命中 0.02 / 0.04 元，未命中 1 / 2 元，输出 4 / 8 元（每百万 tokens，闲/峰）。
  - `deepseek-v4-pro`：缓存命中 0.15 / 0.30 元，未命中 4.5 / 9 元，输出 13.5 / 27 元。
  - 高峰：北京时间周一至周五（不含中国法定节假日）9:00–12:00、14:00–18:00；其余时段（含周末与法定节假日）为空闲。
  - 价格来源：<https://api-docs.deepseek.com/zh-cn/quick_start/pricing>。2026 年法定节假日表随插件内置，2027 年起需更新。
  - 这是**估算值**：余额仍只表示 DeepSeek 账户的余额，与 Token 用量分开统计；Token 是 DSH 客户端全模型口径。自配 provider 的实际价格可能不同（例如 其他渠道的 DeepSeek Flash 这里按 DeepSeek 官方 Flash 价目参考估算）；没有匹配价目的模型只计 Token，响应中的 `usage.unpricedTokens` 会记录其数量。实际费用以各 provider 的账单为准。

## 实现与权限

- 插件包名：`@local/dsh-deepseek-usage`，注册的 Host 路由为 `GET /dsh-deepseek-usage/summary`（同源、需要已认证的浏览器 Peer）。
- 唯一对外网络请求是 DeepSeek 官方余额接口 `https://api.deepseek.com/user/balance`；没有服务器、遥测或本地文件写入。会话日志只读。
- 不读取或保存 API Key 内容；不写 profile 配置。
- 显示资源：`locale/zh.json`、`locale/en.json`、`icon.svg`。

## 文件

| 文件 | 作用 |
|---|---|
| `index.js` | Host 入口：摘要路由、余额查询、会话用量聚合 |
| `usage-core.js` | 纯函数：按日 token 折叠、峰谷价格、跨会话汇总 |
| `client.js` | Client 模块：`sidebar.footer.action` 槽位卡片、自动刷新 |
| `cordis.patch.yml` | Bundle 的插件插入声明 |
| `locale/*.json` | 插件管理页的标题和描述 |
| `icon.svg` | 插件图标 |

## 限制

- 实时会话日志通过 `sessionPersistence` 按 revision 增量缓存；没有日志 revision 变化时不会重新读取。扫描若遇到无法读取的会话会保留上一次成功缓存，并在响应中给出 `unreadableSessions` 数量。
- 峰谷时段用 `step/start` 的时间近似官方“服务端收到请求”的时间；跨越时段边界的请求可能有偏差。
- DeepSeek 官方价目表与节假日表是静态内置的；官方改价后需要更新 `usage-core.js`。非 DeepSeek 系的自配模型只统计 Token，不估算消费。
- 颜色使用宿主主题变量（`--dsw-alias-*` 等），跟随用户当前皮肤与深浅主题；支持浅色和深色主题。
- 只在 DeepSeek Harness Desktop 0.3.0-rc.3 上验证。

## 许可

[MIT](LICENSE)
