# 官网维护

更新内容前读 [中文维护手册](维护手册.md) 和 [新增内容模板](content/新增内容模板.md)。通过 `content/catalog.json` 和 `source/assets/media/` 维护公开内容，使用现有页面生成器。更新后执行构建与检查，以本地浏览器预览并记录 Git 版本。按照用户的当前授权发布。

# 八步赶蝉会员与网站

在 main 开发。主站与九个工具统一维护，实用网站 5 个，创作工具 4 个，微信小程序和文章不需要会员。账号注册后试用 168 小时，到期后用户主动通过支付宝即刻收购买，不自动扣费。授权回调 /member/。不向仓库、前端、聊天或日志写入密钥或用户凭证。

- 修改源文件和 content 后运行 python3 source/build.py、python3 source/check.py、(cd member-system && npm test)。同时提交 docs、member-system/src/pages.json 和对应源文件。请勿直接手改生成的工具页面。
- GitHub Pages 从 main 的 docs 发布。Cloudflare 项目 babuchan-members 以 member-system 为根目录，生产分支原为 member-system-preview。发布前在 Cloudflare 核对当前生产分支。若仍分开，将已验收的 main 快进同步到该分支，不覆盖对方更新。
- 工具入口在 source/assets/membership.js。Worker 在服务端查验资格，然后交付对应 HTML。源码为公开仓库，纯本地工具无法阻止复制或离线继续运行。未来收费的服务端操作必须逐次查验权益。
- 实测用会员中心 /?test=1 创建跳过试用的独立账号，实际付款由本人操作。私钥仅存放在 Cloudflare Secrets。保留既有 D1 数据库和表。
