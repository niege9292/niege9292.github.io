'use strict';
function clock(ms){
 const n=Math.max(0,Math.round(ms)),pad=x=>String(x).padStart(2,'0');
 return pad(Math.floor(n/3600000))+':'+pad(Math.floor(n/60000)%60)+':'+pad(Math.floor(n/1000)%60)+','+String(n%1000).padStart(3,'0');
}
function readClock(s){
 const [a,b,c]=s.replace(',','.').split(':').reverse().map(Number);
 if(a>=60||b>=60)throw Error('请检查字幕时间码。');
 return Math.round((a+b*60+(c||0)*3600)*1000);
}
function subtitles(list){
 return list.map(({start,end,text},i)=>(i+1)+'\n'+clock(start)+' --> '+clock(end)+'\n'+text).join('\n\n')+'\n';
}
function exportText(value,kind,seconds,title){
 const raw=value.trim().replace(/\r\n?/g,'\n');
 if(!raw)throw Error('请先输入解说词或导入字幕。');
 const cues=[];
 if(raw.includes('-->')){
   for(const part of raw.split(/\n\s*\n/)){
     if(!part.includes('-->'))continue;
     const match=part.match(/^(?:[^\n]*\n)?((?:\d+:)?\d\d:\d\d[.,]\d{1,3})\s*-->\s*((?:\d+:)?\d\d:\d\d[.,]\d{1,3})[^\n]*\n([\s\S]+)$/);
     if(!match||match[3].includes('-->'))throw Error('请检查时间码，确保每条字幕间有一个空行。');
     const start=readClock(match[1]),end=readClock(match[2]),text=match[3].replace(/<[^>]+>/g,'').trim();
     if(end<=start||!text)throw Error('存在空白字幕或结束时间过早，请检查。');
     cues.push({start,end,text});
   }
 }
 const plain=cues.length?cues.map(c=>c.text).join('\n'):raw;
 if(kind==='txt')return plain;
 if(kind==='md'){
   const blocks=plain.split(/\n+/).map(t=>t.trim()).filter(Boolean);
   const heading=title.trim()||blocks[0].split(/[。？！]/)[0].slice(0,30)||'文章初稿';
   const escape=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/([\\\x60*_{}[\]()#+.!|~-])/g,'\\$1');
   return '# '+escape(heading)+'\n\n'+blocks.map(t=>escape(t).replace(/([。！？])(?=\S)/g,'$1\n\n')).join('\n\n')+'\n';
 }
 if(cues.length)return subtitles(cues);
 const duration=Math.round(Number(seconds)*1000);
 if(!(duration>=1000&&duration<=36000000))throw Error('请填写视频时长，范围为 1 至 36000 秒。');
 const lines=raw.match(/[^。？！!?；\n]+[。？！!?；]*/gu)?.flatMap(t=>t.trim().match(/.{1,24}/gu)||[])||[];
 if(!lines.length||lines.length>duration/100)throw Error('请检查文本长度和视频时长。');
 const weight=lines.reduce((sum,t)=>sum+t.length,0);
 let offset=0,elapsed=0;
 return subtitles(lines.map((text,i)=>{
   const start=elapsed;offset+=text.length;
   elapsed=(i+1)*100+Math.round((duration-lines.length*100)*offset/weight);
   return {start,end:elapsed,text};
 }));
}
function speechWorker(){
 self.onmessage=async({data})=>{
  try{
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
   env.allowLocalModels=false;env.backends.onnx.wasm.numThreads=1;
   const model=await pipeline('automatic-speech-recognition','onnx-community/whisper-tiny',{
    device:'wasm',dtype:'q8',progress_callback:p=>{
      if(p.status==='progress'&&Number.isFinite(p.progress))postMessage({note:'加载语音识别组件 '+p.file+' · '+Math.round(p.progress)+'%'});
    }
   });
   postMessage({note:'本机转写中，请保持本页打开…'});
   const out=await model(data.audio,{language:data.lang,task:'transcribe',return_timestamps:true,chunk_length_s:30,stride_length_s:5});
   postMessage({out});
  }catch{postMessage({error:true})}
 };
}
(()=>{
 const script=$('#script'),seconds=$('#seconds'),local=$('#local'),progress=$('#progress'),feedback=$('#feedback');
 let job,seq=0,timer,exports=0,answered=false;
 function stop(){
   seq++;clearTimeout(timer);job?.terminate();job=null;
   $('#recognize').disabled=false;$('#stop').hidden=true;progress.textContent='';
 }
 function replaceOK(){return !script.value.trim()||confirm('将替换当前编辑区的文字，是否继续？')}
 $('#try-script').onclick=()=>{
   if(!replaceOK())return;
   stop();local.value='';$('#speech').hidden=true;$('#filename').textContent='原创示例 · 行星与三颗卫星';
   script.value='三颗卫星，围着一颗行星。\n看最里面那颗。\n它已经绕到了另一侧。';seconds.value=6;
   $('#article-title').value='行星与三颗卫星';feedback.textContent='点击「导出字幕 SRT」即可试排。';
   $('#creator').scrollIntoView();script.focus({preventScroll:true})
 };
 local.onchange=async()=>{
   stop();const file=local.files[0],id=seq;
   $('#speech').hidden=true;feedback.textContent='';$('#filename').textContent=file?.name||'未选择文件';
   if(!file)return;
   if(/\.(srt|vtt|txt)$/i.test(file.name)){
     if(file.size>400000){progress.textContent='请导入 10 万字以内的 UTF-8 文本。';return}
     try{
       const text=await file.text();if(id!==seq)return;
       if(text.length>100000)throw Error();
       if(replaceOK()){script.value=text;seconds.value='';$('#article-title').value=''}
     }catch{progress.textContent='读取失败，请使用 10 万字以内的 UTF-8 文本。'}
     return;
   }
   if(file.size>80*1024*1024){progress.textContent='请先将文件缩小至 80 MB 以内。';return}
   $('#speech').hidden=false
 };
 $('#stop').onclick=()=>{stop();progress.textContent='已取消，原稿已保留。'};
 $('#recognize').onclick=async()=>{
   const file=local.files[0];if(!file||!replaceOK())return;
   stop();const id=seq,prior=script.value;
   $('#recognize').disabled=true;$('#stop').hidden=false;progress.textContent='在本机读取音轨…';
   let problem='未能读取音轨，请确认有声音或改用 MP3、WAV、字幕文件。';
   try{
     const ctx=new OfflineAudioContext(1,1,16000);
     const buf=await ctx.decodeAudioData(await file.arrayBuffer());
     if(id!==seq)return;
     if(buf.duration>300){stop();progress.textContent='单次限 5 分钟，请先剪短音频。';return}
     const audio=new Float32Array(buf.length);
     for(let c=0;c<buf.numberOfChannels;c++){const chan=buf.getChannelData(c);for(let i=0;i<audio.length;i++)audio[i]+=chan[i]/buf.numberOfChannels}
     progress.textContent='正在准备识别模型，首次加载较慢…';
     problem='模型加载或转写失败，请检查网络、换用新版 Chrome，或直接导入字幕。';
     const src=URL.createObjectURL(new Blob(['('+speechWorker.toString()+')()'],{type:'text/javascript'}));
     job=new Worker(src,{type:'module'});URL.revokeObjectURL(src);
     const fail=()=>{if(id===seq){stop();progress.textContent=problem}};
     timer=setTimeout(fail,600000);job.onerror=fail;
     job.onmessage=({data})=>{
       if(id!==seq)return;
       if(data.note){progress.textContent=data.note;return}
       if(data.error)return fail();
       stop();
       if(!data.out.text.trim()){progress.textContent='未识别到清晰人声。';return}
       if(script.value!==prior&&!replaceOK())return;
       const chunks=data.out.chunks||[];
       const list=chunks.map((c,i)=>({start:Math.round((c.timestamp?.[0]??0)*1000),end:Math.round((c.timestamp?.[1]??chunks[i+1]?.timestamp?.[0]??buf.duration)*1000),text:c.text.trim()})).filter(c=>c.text);
       script.value=list.length&&list.every(c=>c.end>c.start)?subtitles(list):data.out.text;
       seconds.value=buf.duration.toFixed(1);$('#article-title').value='';
       progress.textContent='转写完成，请校对文字和时间码。';metric('transcribed')
     };
     job.postMessage({audio,lang:$('#language').value},[audio.buffer])
   }catch{if(id===seq){stop();progress.textContent=problem}}
 };
 for(const b of all('[data-output]'))b.onclick=()=>{
   try{
     const kind=b.dataset.output,content=exportText(script.value,kind,seconds.value,$('#article-title').value);
     const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');
     a.href=url;a.download='八步赶蝉-'+({txt:'文字',srt:'字幕',md:'文章初稿'})[kind]+'.'+kind;
     document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
     feedback.textContent='已请求导出，请查看浏览器下载记录。';metric('creator_export');
     if(++exports>=3&&!answered&&$('#poll'))$('#poll').hidden=false
   }catch(e){feedback.textContent=e.message}
 };
 for(const b of all('[data-choice]'))b.onclick=()=>{answered=true;metric('price_'+b.dataset.choice);$('#poll').textContent='已选择，谢谢反馈。本次不产生费用。'};
})();
