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

修改工具后需同步构建后端页面包并运行会员测试。静态预览可检查公开页，完整登录与授权需要正式域名和 Worker。
