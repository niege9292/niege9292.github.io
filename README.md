# 八步赶蝉

独立开发者的产品实验室、知识档案和合作入口。[中文官网](https://niege9292.github.io/) · [English](https://niege9292.github.io/en/)

- `content/catalog.json` 保存对外展示的产品、文章、作品、实验方向、服务和联系渠道。
- `content/ui.json` 保存中英文导航和页面共用文案。
- `source/assets/media/` 保存经审核的公开素材。
- `source/build.py` 用 Python 标准库生成静态页面。`docs/` 是生成结果，由 GitHub Pages 从 `main` 自动发布。
- [中文维护手册](维护手册.md) · [新增内容模板](content/新增内容模板.md)

在仓库根目录使用 Python 3.8 或更新版本运行以下命令。

```sh
python3 source/build.py
python3 source/check.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

浏览器打开 `http://127.0.0.1:8000/`。源码和生成结果须一起提交。需要迁移时，可直接使用 `docs/` 作为静态托管平台的发布目录。

## 通用会员

[会员中心](https://babuchan-members.allangkang92.workers.dev/) · [开发与发布](AGENTS.md) · [支付后端](member-system/README.md)

修改工具后需同步构建后端页面包并运行会员测试。静态预览可检查公开页和免登录工具，完整登录与授权需要正式域名和 Worker。

### 在 Codex 继续开发

选择 GitHub 仓库 `niege9292/niege9292.github.io`，基于 `main` 开始。先读 AGENTS.md。源内容位于 content，工具模板与前端位于 source，通用账号和支付宝接口位于 member-system。GitHub Pages 和 Cloudflare 两边均从 main 部署。

每个浏览器每月共享 3 个免费使用日（北京时间），当日不限次数。注册不会重置免费日。发布后用干净的浏览器验证免登录使用、同日重复使用、额度用完后的登录回跳、账户恢复和会员有效期。需要验证收银台时使用独立测试账号，检查购买前展示的档位和金额，付款由本人确认。付款后刷新权益，再次打开工具，确认不会重复引导购买。
