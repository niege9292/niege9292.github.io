"""Short task-oriented guides built alongside the downloader and included in the sitemap."""
from html import escape

GUIDES = {
    "copy-link": (
        "视频号链接在哪里复制？",
        "打开手机微信里的单条作品，点分享箭头。下排是操作菜单，手指放在这一排向左滑，找「复制链接」。",
        [
            ("先打开作品", "如果你在聊天里看到视频卡片，先点进去。长按卡片复制到的可能只是标题。"),
            ("看分享面板的下半部分", "上面一排通常是最近联系人。滑动下面那排功能图标，找到「复制链接」后轻点一次。不同微信版本的排列会变，部分内容没有该选项。"),
            ("检查粘贴结果", "粘贴到聊天输入框，先不用发。看到 weixin.qq.com/sph/ 后面跟着一串字符，就有了分享网址。整段含网址的分享文字也可以粘贴到工具里。"),
        ],
        "复制时不需要提供微信密码、验证码或浏览器里的登录信息。", "missing-link"),
    "missing-link": (
        "视频号为什么没有「复制链接」？",
        "先看你打开的是电脑端菜单、聊天卡片，还是手机上的单条作品。三个位置里的选项可能不同。",
        [
            ("只有转发、朋友圈、收藏", "这是在电脑上容易遇到的情况。将卡片转发给自己的文件传输助手，在手机微信中打开这张卡片。"),
            ("手机上只看见联系人", "点播放页的分享箭头，在联系人下方找功能按钮。向左滑动这一行，检查后面的选项。"),
            ("仍然没有这个选项", "检查微信是否有更新，再用自己发布且允许分享的普通视频核对菜单。如果仅目标作品没有入口，请尊重来源设置，联系作者索取文件。"),
        ],
        "直播、账号主页、作品卡片和单条视频的网址不能通用。", "copy-link"),
    "computer": (
        "微信视频号怎么下载到电脑？",
        "把作品网址作为文字发到电脑，再用浏览器打开保存工具。能直接取得作者提供的原文件时，优先保存原件。",
        [
            ("从手机把网址传到电脑", "手机打开自己的或获准保存的作品，点分享并复制链接。打开文件传输助手，长按输入框粘贴，确认是网址文字再发送。"),
            ("在电脑上检查来源", "复制网址，粘贴到保存工具。确认来源允许下载并阅读第三方处理说明，再点击「解析作品」。核对标题和预览，避免保存错作品。"),
            ("保存并检查文件", "点击「下载视频」，打开浏览器下载列表，在对应项目旁选择打开所在文件夹。播放文件核对画面、声音和时长。"),
        ],
        "如果只出现封面，就没有取得视频文件。把 JPG 扩展名改成 MP4 不能生成视频。", "mac"),
    "mac": (
        "Mac 怎么下载微信视频号的 MP4？",
        "Mac 微信缺少复制选项时，可以在手机上复制网址，再用文件传输助手把文字发回 Mac。全程无需录屏。",
        [
            ("将卡片换成网址", "Mac 点分享，转发给文件传输助手。在手机微信中打开卡片，进入分享菜单，向左滑动下排，点「复制链接」。把复制的文字发给自己。"),
            ("粘贴到浏览器", "在 Mac 上选中网址按 ⌘C。进入工具后用 ⌘V 粘贴。确认授权后解析，检查是否返回 MP4。没有返回时，请向作者索要原件。"),
            ("在访达中查找", "查看 Safari 或 Chrome 的下载列表，点文件旁边的放大镜或文件夹图标。访达里选中文件按空格可快速预览，用 ⌘I 查看文件信息。"),
        ],
        "MP4 是文件格式，清晰度看实际像素。保存工具不能把低分辨率的源文件恢复成高清原件。", "album"),
    "album": (
        "微信视频号如何保存到手机相册？",
        "先看作品是否提供「保存视频」。浏览器下载的文件有时只进入下载目录，还需要再保存到照片。",
        [
            ("有平台保存入口", "优先使用作品自带的保存功能。若提示权限不足，检查微信是否有添加照片的权限。"),
            ("iPhone 已经下载了文件", "在 Safari 的下载列表或「文件」App 的下载目录中打开已获授权的 MP4，点分享，查看是否有「存储视频」。没有这一项时先确认文件可正常播放。"),
            ("安卓手机找不到视频", "从浏览器下载记录打开文件，或在文件管理的 Download 目录查找。需要时将文件复制到 Movies 目录后刷新相册。不同机型的相册扫描方式可能不同。"),
        ],
        "分享链接和下载凭证都不是本地文件。若原平台禁止保存，请联系作者获取授权和原件。", "computer"),
}


def guide_pages(site_url):
    root = "tools/video-file-saver/"
    for slug, (title, intro, steps, tip, related) in GUIDES.items():
        route = root + slug + "/"
        sections = "".join(f"<li><h2>{escape(h)}</h2><p>{escape(t)}</p></li>" for h, t in steps)
        yield route, f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · 八步赶蝉</title><meta name="description" content="{intro}">
<link rel="canonical" href="{site_url}/{route}">
<link rel="icon" href="../../../assets/mark.svg">
<style>
body{{background:#faf9f5;color:#142d32;font:17px/1.8 system-ui,sans-serif;margin:auto;padding:34px 5vw;max-width:720px}}
a{{color:#08645e;text-underline-offset:4px}}header,footer{{display:flex;gap:18px;flex-wrap:wrap;font-size:15px}}header a:first-child{{margin-right:auto;font-weight:bold;text-decoration:none}}
h1{{font-size:clamp(28px,5vw,40px);line-height:1.3;margin:42px 0 18px}}h2{{font-size:20px;margin-bottom:4px}}p{{margin:0 0 18px;overflow-wrap:anywhere}}
ol{{background:white;padding:12px 24px 12px 48px;border-radius:18px;border:1px solid #dce4e2}}li::marker{{color:#08645e;font-weight:bold}}
aside{{font-size:15px;padding:16px;background:#e1f3ed;border-radius:12px;margin:20px 0}}footer{{border-top:1px solid #dce4e2;padding:20px 0}}small{{display:block;margin:26px 0;color:#586769}}
</style></head><body>
<header><a href="../../../">八步赶蝉</a><a href="../#guide">复制链接图解</a><a href="../#tutorials">全部指南</a></header>
<main><h1>{title}</h1><p>{intro}</p><ol>{sections}</ol><aside>{tip}</aside>
<p>接着看　<a href="../{related}/">{GUIDES[related][0]}</a></p>
<small>只保存本人或已获授权且来源允许下载的公开作品。请勿绕过访问限制、搬运或擅自商用。本站与微信无官方关联。</small></main>
<footer><a href="../">打开保存工具</a><a href="../#terms">使用条款</a><a href="../#privacy">隐私说明</a><a href="../#report">版权投诉与申诉</a></footer></body></html>"""
