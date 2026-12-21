# 八步赶蝉统一会员中心（独立 Worker）
官网主站与会员服务在同一个仓库。官网的 5 个实用网站及 4 个创作工具共享每月 3 个免费使用日及同一个支付宝时长包。会员中心为独立的 Cloudflare Worker。
 
## 本版功能
- 用户自选账号和密码，可用浏览器保存。注册页接受 15 至 128 个字符的密码。前端通过 Web Crypto PBKDF2-SHA256 加独立随机盐派生登录凭证，后端保存凭证哈希。恢复文件含账号和一次性恢复码，请单独保管。重置密码后旧恢复码和全部登录状态失效。密码和备份同时遗失时无法自助恢复。
- D1 持久化随机 UUID 用户 ID（即 `external_buyer_id`），应用签名、支付宝公钥验签、HTTPS、HttpOnly/Secure Cookie、同源 POST、限流、过期数据清理。
- `charge.query` 获取真实档位及可售状态；`purchase.consult` 查询购买入口和当前权益。选档后按实时可售 SKU 调用 purchase.create，未指定档位时使用托管购买页选择。本系统不向支付宝传入金额、不直接扣款、不自行生成支付宝订单。
- 只有已验签且 `decision=ALLOW`、有效期覆盖当前北京时间时才确认会员生效。支付返回、查询超时、HTTP 成功或用户截图都不能开通会员。固定周期以支付宝有效期为准，不自动续费；有效会员不引导重复购买。
- 官网采用授权码及 PKCE S256 接入，回调地址固定为 https://niege9292.github.io/member/ 。浏览器保存 24 小时有效的访问令牌，退出中心登录会撤销令牌。
 
## 后端部署（Cloudflare Workers + D1）
 
需要用户自己的 Cloudflare 账号，操作不需要把支付宝私钥发给他人。不保证 `workers.dev` 在大陆所有网络直连可用；部署后务必真实网络测试。如实际商用需要其他备案/主体/资质或支付场景审核，遵守平台及所在地要求，不能用 Worker 绕过。
 
1. 在本地终端克隆仓库，切换 main，进入本目录。安装官方 Wrangler CLI（建议 Node 24+，用于本地 SQLite 测试），登录自己的 Cloudflare。
 
   ```sh
   git clone --branch main https://github.com/niege9292/niege9292.github.io.git
   cd niege9292.github.io/member-system
   npm test
   npx wrangler login
   npx wrangler d1 create babuchan-members
   ```
 
2. 仅搭建新实例时，把新 D1 的 database_id 写入新实例的 wrangler.toml，保留绑定名 DB。更新现有实例时沿用原 D1。先执行数据库迁移，然后部署。
 
   ```sh
   npx wrangler d1 migrations apply DB --remote
   npx wrangler deploy
   ```
 
   在新环境验收前设置 `PAYMENTS_ENABLED = "false"`，此时不会产生真实支付入口。若使用 Workers 的 Git 集成，将根目录设为 `member-system`、分支设为 main，先确认 D1 数据库迁移已完成。
 
3. 在 Cloudflare 控制台 → Workers & Pages → babuchan-members → Settings → Variables and Secrets，新增两个 Secret（加密变量），或执行以下交互式命令，在自己的电脑输入，不要发送给聊天机器人、写进 GitHub、URL、网页 JS 或日志。
 
   ```sh
   npx wrangler secret put ALIPAY_PRIVATE_KEY
   npx wrangler secret put ALIPAY_PUBLIC_KEY
   ```
 
   - `ALIPAY_PRIVATE_KEY`：本机支付宝密钥工具生成的应用私钥，必须是 RSA2 PKCS8 格式（支持 PEM 或无首尾标记单行 Base64）。如是 PKCS1，先通过官方工具转换至 PKCS8。
   - `ALIPAY_PUBLIC_KEY`：开放平台配置完成后下载的**支付宝公钥**，不是自己上传的应用公钥。支持 SPKI PEM 或单行 Base64。
   - 应用 ID：`2021007135602193`；商品 ID：`DIRECT_e410df4eb01f3ca78b76b87a01e34876`，已经在代码固定为非秘密配置。
   - 请保留这些密钥的安全备份；任何私钥泄漏后立即在支付宝重新配置并在服务端替换。
 
4. 检查 `/api/health` 和 `/api/catalog`。生产使用 `PAYMENTS_ENABLED = "true"`，关闭新购买可将其改为 `"false"` 后重新部署，不会取消已有权益。
5. 访客直接加载静态版本。浏览器在使用时按北京时间记录日期，每月最多记录 3 天。仅打开页面和视频解析失败不消耗天数。免费日用尽后，下次打开需登录并通过 /api/entitlement 校验。已打开的本地编辑器不会被强制中断。清理存储、更换设备或离线复制可以重置本地限制，所有计费的服务端操作仍应独立检查权益。
6. 账号首次访问时按需创建 password_accounts 表，保留原买家 ID。原测试买家可在「忘记密码」中选一个未占用的账号，使用原完整密钥作恢复码，设置新密码并保存备份。线上购买会真实扣款，日常回归请使用内存数据库和模拟支付。

## 网站接入方式（后续每个应用）
 
只在已经公开的服务范围内开放会员。把可信应用登记在 Worker 的 `CLIENTS_JSON`（普通配置）的 JSON 中，精确 HTTPS 回调地址，不支持通配符：
 
```json
{"tool-a":{"name":"工具 A","redirects":["https://tool.example.com/member-callback"]}}
```
 
1. 应用自己生成随机 `state`（至少 32 字符）和 PKCE `code_verifier`（43-128 字符），在应用自己的安全会话中保存；以 Base64URL(SHA256(verifier)) 得到 43 字符 `code_challenge`。浏览器顶级导航到会员中心 `/connect?client_id=tool-a&redirect_uri=...&state=...&code_challenge=...`。中心确认已登录并征得用户同意；会回调该预先登记地址，带一次性 `code` 与原 `state`。拒绝不匹配的 state，回调应尽快清除 URL 参数。
2. 应用服务器 POST `/api/exchange`（JSON：`code, client_id, redirect_uri, code_verifier`）换取 24 小时有效、仅可读会员权益的 Bearer access_token；授权码只能兑换一次。服务器应优先保存在它的安全会话，而非前端 localStorage。该 token 不得写入 URL 或日志。过期后重新导航授权。
3. 应用服务器 GET `/api/entitlement`，设置 `Authorization: Bearer <token>`，只在 HTTP 200 且返回 `active === true` 且 `decision` 为 `ALLOW` 时执行付费功能；遇到任何错误拒绝开通，必要时提示重新登录。每次关键付费操作由服务端重新核验，不信任客户端或通过跳转猜测支付结果。
 
   浏览器可通过被登记的来源读取本接口（不发送中心 Cookie），但 **GitHub Pages 客户端 JS 无法成为可靠的付费权限边界**。原本纯浏览器完成的功能，单纯按钮隐藏可被绕过；真实付费价值需要在受控服务端交付（例如生成 API、云端保存、付费资源等）。不要售卖前端隐藏的现有免费功能作为唯一权益。
 
## 本地测试与官方依据
- `npm test`：Node 24 使用内存 SQLite 模拟 D1、临时 RSA 密钥验证协议，不需要 npm 安装依赖，不联网、不生成真实支付。
- `npx wrangler dev`：实际 Workers 本地预览需要 Wrangler，先执行 `npx wrangler d1 migrations apply DB --local`。请在本地禁用销售，勿注入生产私钥。
- 支付宝官方文档：【[即刻收直连接入指南](https://aipay.alipay.com/docs/vibe-pay/nowpay/direct/nowpay-direct.html)】、[商品收费查询](https://aipay.alipay.com/docs/vibe-pay/nowpay/direct/api-list/charge_query.md)、[用户权益查询](https://aipay.alipay.com/docs/vibe-pay/nowpay/direct/api-list/purchase_consult.md)。
- Cloudflare 官方文档：[Workers静态资源](https://developers.cloudflare.com/workers/static-assets/get-started/)、[D1迁移](https://developers.cloudflare.com/d1/cli-commands/)、[Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)。

### Cloudflare Git 构建

专用 Worker `babuchan-members` 的生产构建分支设置为 `main`，根目录为 `member-system`，部署命令为 `npx wrangler deploy`。此分支同时负责发布官网与真实支付服务。生产密钥仅在运行时密钥面板配置，不得提交到仓库。
