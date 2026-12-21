"""Render the bilingual, client-side QR workspace."""
from html import escape


def qr_view(lang, default_url):
    def t(zh, en):
        return zh if lang == "zh" else en

    return f"""<section id="qr-studio" data-lang="{lang}" aria-label="{t('二维码编辑器', 'QR editor')}">
<div class="qr-controls">
<fieldset class="qr-entry"><legend>{t('二维码内容', 'Code content')}</legend>
<div class="qr-tabs"><label><input type="radio" name="qr-mode" value="url" checked><span>{t('网址', 'URL')}</span></label>
<label><input type="radio" name="qr-mode" value="text"><span>{t('文本', 'Text')}</span></label></div>
<label class="qr-field" id="qr-source-label" for="qr-source">{t('要打开的网址', 'Destination URL')}</label>
<textarea id="qr-source" rows="2" maxlength="5000" spellcheck="false" autocapitalize="off" inputmode="url">{escape(default_url)}/</textarea>
<small>{t('用自己的内容替换示例，右侧预览会随之更新。', 'Replace the example to update the preview as you type.')}</small>
</fieldset>
<fieldset><legend>{t('外观', 'Appearance')}</legend>
<div class="qr-pair">
<label class="qr-field">{t('码点颜色', 'Ink color')}<input id="qr-ink" type="color" value="#17251c"></label>
<label class="qr-field">{t('背景颜色', 'Background')}<input id="qr-paper" type="color" value="#ffffff"></label>
</div>
<label class="qr-field" for="qr-logo">{t('中心标志（可选）', 'Center logo (optional)')}</label>
<input id="qr-logo" type="file" accept="image/png,image/jpeg,image/webp">
<small>PNG / JPEG / WebP · 4 MB</small>
<button id="qr-clear-logo" class="qr-link" type="button" hidden>{t('移除标志', 'Remove logo')}</button>
<div class="qr-pair">
<label class="qr-field">{t('容错等级', 'Error correction')}<select id="qr-correction"><option value="M">{t('标准（M）','Standard (M)')}</option><option value="Q">{t('较高（Q）','Higher (Q)')}</option><option value="H">{t('最高（H）','Highest (H)')}</option></select></label>
<label class="qr-field">{t('导出大小', 'Export size')}<select id="qr-size"><option>300</option><option>512</option><option selected>1000</option><option>2000</option><option>3000</option></select></label>
</div>
<label for="qr-margin" class="qr-field">{t('四周留白','Quiet zone')}</label>
<select id="qr-margin">
<option value="2" selected>{t('紧凑 · 2 个码点','Compact · 2 modules')}</option>
<option value="4">{t('印刷标准 · 4 个码点','Print standard · 4 modules')}</option>
</select><small id="qr-margin-tip"></small>
</fieldset></div>
<div class="qr-result"><div class="qr-result-head"><h2>{t('实时预览', 'Live preview')}</h2><small id="qr-dim"></small></div>
<div class="qr-stage" id="qr-stage"><div id="qr-drawing"></div><p id="qr-placeholder" hidden>{t('等待有效内容', 'Waiting for valid content')}</p></div>
<p class="qr-use" id="qr-destination" dir="auto"></p>
<p class="qr-message" id="qr-status" role="status"></p>
<div class="qr-export"><label class="qr-field">{t('文件格式', 'File format')}<select id="qr-format"><option>PNG</option><option>SVG</option><option>JPG</option><option>PDF</option></select></label>
<button class="button primary" id="qr-export" type="button">{t('下载 PNG', 'Download PNG')}</button></div>
<button class="qr-link" id="qr-copy" type="button" hidden>{t('复制二维码图片', 'Copy QR image')}</button>
<small>{t('静态二维码永久有效，直接打开原网址。能否访问取决于原网址是否仍可用。印刷前建议先实扫。', 'Static QR codes never expire. A URL code works as long as the destination does. Test the code before printing.')}</small></div></section>"""
