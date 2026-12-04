# 八步赶蝉 · Niege

独立开发者官网 · [niege9292.github.io](https://niege9292.github.io/)

## 目录与本地维护

- `source/build.py` 保存中英文文案、页面结构和链接。
- `source/assets/` 保存 CSS、JavaScript 和品牌图标。
- `docs/` 是生成后的静态网站，也是 GitHub Pages 发布目录。
- `.github/ISSUE_TEMPLATE/collaboration.md` 提供公开合作及反馈入口。

使用 Python 3.8 或更新版本。在仓库根目录运行：

```sh
python3 source/build.py
python3 -m http.server 8000 --directory docs
```

在浏览器打开 `http://localhost:8000/`。每次编辑源文件后重新生成 `docs/`，并将源文件与生成结果一起提交。

## 自动部署

GitHub Pages 监听 `main` 分支的 `/docs` 目录。推送到 `main` 后，GitHub 自动发布静态文件。`docs/.nojekyll` 让 GitHub 按静态文件发布。部署记录可在仓库的 Actions 页面查看。

## 新内容与迁移

- 新产品发布时，在中英文页面添加真实简介、详情路由、使用教程和公开下载地址。产品未发布时，可继续列在关注方向中。官网仓库仅保存适合公开的资料。
- 在 `TEXT` 中维护中英文内容。新增页面时，在 `main()` 注册同一条路由的两种语言。在确认实际账号地址后更新联系区。
- 需要迁移时，将 `docs/` 作为任一静态托管平台的发布目录。使用 `NIEGE_SITE_URL=https://新网址 python3 source/build.py` 更新 canonical 和语言版本链接，并同步更新 GitHub 个人主页链接。绑定独立域名时按托管平台指引设置 DNS 与 HTTPS。

The site uses static HTML, CSS, and JavaScript. All runtime assets are served locally. Push the generated `docs/` directory and its source together when publishing changes.
