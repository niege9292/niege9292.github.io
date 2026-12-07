"""Localized interfaces for the site’s browser-based tools."""
from html import escape

TOOLS = {
    "quota": {
        "zh": {
            "nav": "返回产品详情", "platform": "平台或模型", "platform_hint": "例如 ChatGPT · GPT-5",
            "reset": "平台显示的恢复时间", "save": "保存倒计时", "edit_save": "保存修改",
            "cancel": "取消编辑", "items": "我的倒计时", "empty": "添加第一条记录，方便安排下一次使用。",
            "note": "请从平台界面查看恢复时间，再手动填入。记录保存在当前浏览器，平台变动时请以实际显示为准。日历文件可导入日历应用。",
            "edit": "编辑", "remove": "移除", "calendar": "导出日历", "ready": "已到记录的恢复时间",
            "remaining": "剩余 {hours} 小时 {minutes} 分钟", "storage_error": "浏览器未能保存记录，刷新后本次变更会丢失。",
            "invalid": "请输入有效的平台名称和恢复时间。",
        },
        "en": {
            "nav": "Product details", "platform": "Platform or model", "platform_hint": "e.g. ChatGPT · GPT-5",
            "reset": "Reset time shown by the platform", "save": "Save countdown", "edit_save": "Save changes",
            "cancel": "Cancel edit", "items": "My countdowns", "empty": "Add a reset time to plan your next session.",
            "note": "Check the reset time in your platform and enter it manually. Records stay in this browser. Refer to the platform if its estimate changes. Calendar files can be imported into a calendar app.",
            "edit": "Edit", "remove": "Remove", "calendar": "Export calendar event", "ready": "Recorded reset time reached",
            "remaining": "{hours} h {minutes} m remaining", "storage_error": "Your browser could not save the changes. They will be lost on reload.",
            "invalid": "Enter a valid platform name and reset time.",
        },
    },
}


def quota(m):
    return f"""<form id="product-form" class="work-panel">
<div class="field-pair"><label for="quota-platform">{m['platform']}<input id="quota-platform" required maxlength="80" placeholder="{m['platform_hint']}"></label>
<label for="quota-reset">{m['reset']}<input id="quota-reset" type="datetime-local" required></label></div>
<div class="actions"><button class="button primary" type="submit" id="quota-save">{m['save']}</button>
<button class="button" type="button" id="quota-cancel" hidden>{m['cancel']}</button></div>
</form>
<section class="work-panel"><h2>{m['items']}</h2><p id="quota-empty">{m['empty']}</p><ul id="quota-list" class="quota-list"></ul></section>"""


def personal_countdowns(locale):
    messages = {key: escape(value, quote=True) for key, value in TOOLS["quota"][locale].items()}
    attributes = " ".join(f'data-{key.replace("_", "-")}="{value}"' for key, value in messages.items())
    return f"""<div class="product-tool" data-kind="quota" {attributes}><p>{messages['note']}</p>
{quota(messages)}<p class="status" id="product-status" role="status"></p></div>"""
