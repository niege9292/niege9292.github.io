// No media, files or transcripts are written to storage.
export function transcript(file) {
  if(typeof file?.name!=='string'||file.name.length>255||typeof file.text!=='string'||!/\.(vtt|srt|txt)$/i.test(file.name))return null;
  const title=file.name.replace(/\.[^.]+$/,'').replace(/[\x00-\x1f]/g,' ').trim()||'未命名';
  const raw=file.text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
  if(!raw || raw.includes('\0'))return null;
  if(/\.txt$/i.test(file.name))return {title,text:raw};
  const cues=[];
  const time=/^(?:\d{1,4}:)?\d\d:\d\d[,.]\d{1,3}\s*-->\s*(?:\d{1,4}:)?\d\d:\d\d[,.]\d{1,3}(?:\s.*)?$/;
  for(const block of raw.split(/\n[ \t]*\n+/)){
    const lines=block.trim().split('\n');
    if(/^(NOTE|STYLE|REGION)(\s|$)/.test(lines[0]))continue;
    const start=lines.findIndex(s=>time.test(s.trim()));
    if(start<0)continue;
    const cue=lines.slice(start+1).map(v=>v.trim()).join(' ')
      .replace(/<\/?(?:b|i|u|ruby|rt|v|lang|c)(?:[. ][^<>]*)?>|<[\d:.]+>/gi,'')
      .replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&nbsp;',' ').replaceAll('&amp;','&').trim();
    if(cue)cues.push(cue);
  }
  if(!cues.length)return null;
  return {title,text:cues.join('\n')};
}
