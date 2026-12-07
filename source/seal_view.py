"""Bilingual interface for the local stamp designer."""


def seal_view(lang):
    def tr(zh, en):
        return en if lang == "en" else zh

    def options(items):
        return "".join(f'<option value="{key}">{tr(zh, en)}</option>' for key, zh, en in items)

    def slider(key, zh, en, low, high, value, step=1):
        return (f'<label for="stamp-{key}">{tr(zh,en)} <output id="stamp-{key}-value" for="stamp-{key}">{value}</output></label>'
                f'<input id="stamp-{key}" type="range" min="{low}" max="{high}" step="{step}" value="{value}">')

    shapes = options([("round", "圆章", "Round"), ("oval", "椭圆章", "Oval"), ("square", "方章", "Square")])
    motifs = options([("star", "五角星", "Star"), ("book", "翻开的书", "Open book"), ("leaf", "叶片", "Leaf"),
                      ("diamond", "菱形", "Diamond"), ("none", "留白", "None")])
    fonts = options([("serif", "宋体／衬线", "Serif"), ("sans", "黑体／无衬线", "Sans serif")])
    textures = options([("solid", "匀墨", "Solid"), ("grain", "印泥颗粒", "Grain")])
    templates = [
        ("studio", "工作室圆章", "Studio round"),
        ("library", "藏书椭圆章", "Bookplate oval"),
        ("artist", "作者方章", "Artist square"),
    ]
    styles = "".join(f'<button type="button" data-stamp-template="{key}" '
                     f'aria-pressed="{str(key == "studio").lower()}"><span class="stamp-swatch" aria-hidden="true"></span>'
                     f'<span>{tr(zh,en)}</span></button>' for key, zh, en in templates)
    return f"""<section id="seal-editor" data-lang="{lang}" aria-label="{tr('印章编辑器','Stamp editor')}">
<div class="stamp-templates" role="group" aria-label="{tr('印章模板','Stamp templates')}">{styles}</div>
<div class="stamp-workspace">
<div class="stamp-preview-panel">
  <div class="stamp-worktop"><h2>{tr('印样','Proof')}</h2><span id="stamp-dimensions"></span></div>
  <div id="stamp-proof" role="img" aria-label="{tr('当前印章预览','Current stamp preview')}"></div>
  <div class="stamp-exports"><button type="button" id="stamp-png" class="button primary">{tr('下载透明 PNG','Download PNG')}</button>
  <button type="button" id="stamp-svg" class="button">{tr('下载 SVG','Download SVG')}</button></div>
  <p class="stamp-caption">{tr('PNG 适合放进图片或文档，SVG 可无损缩放。','Use transparent PNG in a document or SVG for scalable artwork.')}</p>
  <p id="stamp-status" role="status"></p>
</div>
<div class="stamp-controls">
 <h2>{tr('编辑印章','Edit stamp')}</h2>
 <label for="stamp-name">{tr('主文字','Main inscription')}</label><input id="stamp-name" maxlength="48" type="text">
 <label for="stamp-caption">{tr('中部题字','Center caption')}</label><input id="stamp-caption" maxlength="24" type="text">
 <label for="stamp-foot">{tr('下款','Lower inscription')}</label><input id="stamp-foot" maxlength="32" type="text">
 <div class="stamp-pair">
 <div><label for="stamp-shape">{tr('章形','Shape')}</label><select id="stamp-shape">{shapes}</select></div>
 <div><label for="stamp-motif">{tr('中心图案','Center mark')}</label><select id="stamp-motif">{motifs}</select></div>
 </div>
 <div class="stamp-inks"><label for="stamp-ink">{tr('印色','Ink')}</label>
 <div class="stamp-colors">
 <button type="button" data-ink="#b2382a" aria-label="{tr('朱砂红','Vermilion')}"></button>
 <button type="button" data-ink="#174d55" aria-label="{tr('黛青','Deep teal')}"></button>
 <button type="button" data-ink="#30333b" aria-label="{tr('墨黑','Ink black')}"></button>
 <input id="stamp-ink" type="color" title="{tr('自选印色','Custom ink color')}" value="#b2382a">
 </div></div>
 <details class="stamp-details"><summary>{tr('尺寸、字体与印泥','Size, type & finish')}</summary>
 <div class="stamp-pair"><div><label for="stamp-mm">{tr('宽度（毫米）','Width (mm)')}</label><input type="number" id="stamp-mm" value="40" min="15" max="100" step="1"></div>
 <div><label for="stamp-type">{tr('字体','Typeface')}</label><select id="stamp-type">{fonts}</select></div></div>
 <label for="stamp-weight">{tr('边框粗细','Border weight')}</label><input id="stamp-weight" type="range" min="2" max="10" value="5">
 <div class="stamp-pair"><div><label for="stamp-texture">{tr('墨迹','Finish')}</label><select id="stamp-texture">{textures}</select></div>
 <label class="stamp-check"><input type="checkbox" id="stamp-inner" checked>{tr('双层边框','Double border')}</label></div>
 </details>
 <details class="stamp-details"><summary>{tr('排版与边框','Layout & borders')}</summary>
 <label for="stamp-border">{tr('外框样式','Outer border')}</label>
 <select id="stamp-border">{options([('solid','实线','Solid'),('dash','虚线','Dashed'),('none','无外框','None')])}</select>
 {slider('lettering','主文字大小（%）','Main text size (%)',65,135,100)}
 {slider('markScale','中心图案大小（%）','Center mark size (%)',50,150,100)}
 {slider('rotation','旋转（°）','Rotation (°)',-15,15,0)}
 </details>
 <details class="stamp-details" open><summary>{tr('做旧与模糊','Distress & blur')}</summary>
 {slider('wear','缺墨／做旧强度','Worn ink intensity',0,100,0)}
 {slider('blur','边缘模糊','Edge blur',0,3,0,0.1)}
 {slider('opacity','印色浓度（%）','Ink opacity (%)',20,100,100)}
 </details>
 <details class="stamp-details"><summary>{tr('保存或载入设计','Save or load a design')}</summary>
 <p>{tr('用模板文件保留可编辑的文字和样式。','Save an editable copy of the text and styling as a template file.')}</p>
 <div class="stamp-exports"><button type="button" class="button" id="stamp-save">{tr('保存模板','Save template')}</button>
 <label class="button stamp-load">{tr('载入模板','Load template')}<input type="file" id="stamp-load" accept=".json,application/json"></label></div></details>
</div></div></section>"""
