# 八步赶蝉统一会员中心（独立 Worker）
本目录是与官网 `docs/` 完全分离的服务；此分支不会改动现有工具或官网发布内容。应用 ID 与商品 ID 已绑定到已签约的即刻收直连时长包。**默认关闭购买**，不允许接入尚未交付的付费服务。
 
## 本版功能
- 中心账号：昵称＋系统生成的 256 位随机登录密钥（仅首次和更换时显示），无手机号、短信或邮箱依赖。登录密钥、会话、授权码与应用令牌均只保存 SHA-256 哈希。登录密钥若遗失且无其他登录凭证，暂不支持自助找回；请用密码管理器保存。
- D1 持久化随机 UUID 用户 ID（即 `external_buyer_id`），应用签名、支付宝公钥验签、HTTPS、HttpOnly/Secure Cookie、同源 POST、限流、过期数据清理。
- `charge.query` 获取真实档位及可售状态；`purchase.consult` 查询购买入口和当前权益。档位由支付宝托管购买页选择，本系统不传入金额、不直接扣款、不自行生成支付宝订单。
- 只有已验签且 `decision=ALLOW`、有效期覆盖当前北京时间时才确认会员生效。支付返回、查询超时、HTTP 成功或用户截图都不能开通会员。固定周期以支付宝有效期为准，不自动续费；有效会员不引导重复购买。
- 独立网站可通过授权码＋PKCE S256 连接同一账号，通过中心后端实时验证权益。尚未修改任何静态工具，也未把它们标成付费。
 
## 后端部署（Cloudflare Workers + D1）
 
需要用户自己的 Cloudflare 账号，操作不需要把支付宝私钥发给他人。不保证 `workers.dev` 在大陆所有网络直连可用；部署后务必真实网络测试。如实际商用需要其他备案/主体/资质或支付场景审核，遵守平台及所在地要求，不能用 Worker 绕过。
 
1. 在本地终端克隆仓库，切换开发分支，进入本目录。安装官方 Wrangler CLI（建议 Node 24+，用于本地 SQLite 测试），登录自己的 Cloudflare。
 
   ```sh
   git clone --branch member-system-preview https://github.com/niege9292/niege9292.github.io.git
   cd niege9292.github.io/member-system
   npm test
   npx wrangler login
   npx wrangler d1 create babuchan-members
   ```
 
2. 将返回的真实 D1 database_id 替换 wrangler.toml 中的全零占位值，保留绑定名 DB。先执行数据库迁移，然后部署。
 
   ```sh
   npx wrangler d1 migrations apply DB --remote
   npx wrangler deploy
   ```
 
   保持 `PAYMENTS_ENABLED = "false"`，此时不会产生真实支付入口。若使用 Workers 的 Git 集成，将根目录设为 `member-system`、分支设为本开发分支，先确认 D1 数据库迁移已完成。
 
3. 在 Cloudflare 控制台 → Workers & Pages → babuchan-members → Settings → Variables and Secrets，新增两个 Secret（加密变量），或执行以下交互式命令，在自己的电脑输入，不要发送给聊天机器人、写进 GitHub、URL、网页 JS 或日志。
 
   ```sh
   npx wrangler secret put ALIPAY_PRIVATE_KEY
   npx wrangler secret put ALIPAY_PUBLIC_KEY
   ```
 
   - `ALIPAY_PRIVATE_KEY`：本机支付宝密钥工具生成的应用私钥，必须是 RSA2 PKCS8 格式（支持 PEM 或无首尾标记单行 Base64）。如是 PKCS1，先通过官方工具转换至 PKCS8。
   - `ALIPAY_PUBLIC_KEY`：开放平台配置完成后下载的**支付宝公钥**，不是自己上传的应用公钥。支持 SPKI PEM 或单行 Base64。
   - 应用 ID：`2021007135602193`；商品 ID：`DIRECT_e410df4eb01f3ca78b76b87a01e34876`，已经在代码固定为非秘密配置。
   - 请保留这些密钥的安全备份；任何私钥泄漏后立即在支付宝重新配置并在服务端替换。
 
4. 打开实际 Worker URL。检查 `/api/health`（仅检查配置是否存在），再访问 `/api/catalog`（真实签名调用，即刻收应返回可售的四档价格、时长）。会员中心应显示已连接但销售关闭。用测试账户注册并再次登录，核对未付费显示。若接口报错，核对 AppID、商品归属、平台权限、RSA2 密钥配对和接口 IP 规则；真实联调前不配置全量 IP 白名单，不要填写电脑 IP。若实际 API 强制固定出口，需另用合规支持固定出口的后端。
 
5. **开售门槛**：确认商品服务范围、退款/售后与隐私说明，至少接入并交付一个真实付费功能，验证大陆环境下 Worker 可访问；再把 `PAYMENTS_ENABLED` 改为 `"true"` 并重新部署以进行已授权的小额真实测试。以支付宝实际购买页选择周卡，核验价格、扫码或跳转、支付后有效期、跨设备登录、原有权益拦截重复购买、退款后权益及过期处理。测试通过并获公开发布确认后，才在主站增加入口。若异常应立即关闭销售并排查，已有会员仍按支付宝权益查询结果处理。
 
Cloudflare 免费额度、区域可达性及真实支付宝 QR 返回尚未验证；本版未申请收费套餐，也未执行真实扣款。
 
## 网站接入方式（后续每个应用）
 
只在已经公开的服务范围内开放会员。把可信应用登记在 Worker 的 `CLIENTS_JSON`（普通配置）的 JSON 中，精确 HTTPS 回调地址，不支持通配符：
 
```json
{"tool-a":{"name":"工具 A","redirects":["https://tool.example.com/member-callback"]}}
```
 
1. 应用自己生成随机 `state`（至少 32 字符）和 PKCE `code_verifier`（43-128 字符），在应用自己的安全会话中保存；以 Base64URL(SHA256(verifier)) 得到 43 字符 `code_challenge`。浏览器顶级导航到会员中心 `/connect?client_id=tool-a&redirect_uri=...&state=...&code_challenge=...`。中心确认已登录并征得用户同意；会回调该预先登记地址，带一次性 `code` 与原 `state`。拒绝不匹配的 state，回调应尽快清除 URL 参数。
2. 应用服务器 POST `/api/exchange`（JSON：`code, client_id, redirect_uri, code_verifier`）换取 1 小时有效、仅可读会员权益的 Bearer access_token；授权码只能兑换一次。服务器应优先保存在它的安全会话，而非前端 localStorage。该 token 不得写入 URL 或日志。过期后重新导航授权。
3. 应用服务器 GET `/api/entitlement`，设置 `Authorization: Bearer <token>`，只在 HTTP 200 且返回 `active === true` 且 `decision === "ALLOW"` 时执行付费功能；遇到任何错误拒绝开通，必要时提示重新登录。每次关键付费操作由服务端重新核验，不信任客户端或通过跳转猜测支付结果。
 
   浏览器可通过被登记的来源读取本接口（不发送中心 Cookie），但 **GitHub Pages 客户端 JS 无法成为可靠的付费权限边界**。原本纯浏览器完成的功能，单纯按钮隐藏可被绕过；真实付费价值需要在受控服务端交付（例如生成 API、云端保存、付费资源等）。不要售卖前端隐藏的现有免费功能作为唯一权益。
 
## 本地测试与官方依据
- `npm test`：Node 24 使用内存 SQLite 模拟 D1、临时 RSA 密钥验证协议，不需要 npm 安装依赖，不联网、不生成真实支付。
- `npx wrangler dev`：实际 Workers 本地预览需要 Wrangler，先执行 `npx wrangler d1 migrations apply DB --local`。默认配置没有私钥且销售关闭，没有模拟支付入口。
- 支付宝官方文档：【[即刻收直连接入指南](https://aipay.alipay.com/docs/vibe-pay/nowpay/direct/nowpay-direct.html)】、[商品收费查询](https://aipay.alipay.com/docs/vibe-pay/nowpay/direct/api-list/charge_query.md)、[用户权益查询](https://aipay.alipay.com/docs/vibe-pay/nowpay/direct/api-list/purchase_consult.md)。
- Cloudflare 官方文档：[Workers静态资源](https://developers.cloudflare.com/workers/static-assets/get-started/)、[D1迁移](https://developers.cloudflare.com/d1/cli-commands/)、[Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)。

### Cloudflare Git 构建

专用 Worker `babuchan-members` 的生产构建分支设置为 `member-system-preview`，根目录为 `member-system`，部署命令为 `npx wrangler deploy`。初期关闭正式收款，并且不修改个人站主分支。生产密钥仅在运行时密钥面板配置，不得提交到仓库。
