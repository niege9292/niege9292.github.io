'use strict';
const Studio=(()=>{
  const models=[
    ['qinghe','青禾','棕色短发'],['zhizhi','栀栀','黑长直'],['momo','沫沫','运动马尾'],['yulan','玉兰','港风卷发'],
    ['tangli','棠梨','法式通勤'],['nanyin','南音','雀斑暖肤'],['chenye','辰野','清爽少年感'],['ajin','阿晋','沉稳绅士']
  ].map(([id,name,look])=>({id,name,look,image:'./media/models/'+id+'.jpg'}));
  const provider={jimeng:{name:'即梦',url:'https://jimeng.jianying.com/ai-tool/generate/?type=image'},chatgpt:{name:'ChatGPT',url:'https://chatgpt.com/'}};
  const videoURL='https://jimeng.jianying.com/ai-tool/home?activeTab=short_video&type=video';
  const platforms={moments:'微信朋友圈',wechat:'微信贴图号',red:'小红书',weibo:'微博'};
  const videoExamples={outfit:['针织开衫换成风衣','运动装换成连衣裙','浅色衬衣换牛仔套装'],move:['回头挥手','轻快街舞两个八拍','从远处走向镜头'],scene:['街角转到海边','花店转到书店','白天转到夜景']};
  const styles={
    outfit:{title:'转身换装',detail:'半转身经过遮挡，换成另一套完整穿搭；前后姿态和光线连续。'},
    move:{title:'人物动作',detail:'先从街角缓步走来，再回头向镜头挥手；步伐自然，五官稳定。'},
    scene:{title:'场景切换',detail:'跟拍主角走过前景遮挡，在相同动作位置切换到新地点，镜头平稳。'}
  };
  function stamp(g){if(g.mode==='video')return g.virtual?'AI 生成视频 · 虚构人物':'AI 生成视频';if(g.engine==='imported')return g.origin==='ai'?'含 AI 生成画面':'';return g.virtual||g.seed?'AI 生成图片 · 虚构人物':'AI 生成图片'}
  function context(g){if(g.mode==='video')return g.topic||'镜头练习';if(g.seed)return '深圳周末';return g.topic||String(g.title||'生活随拍').trim().slice(0,16)}
  function draft(g,p='wechat',variant=0,fresh=false){
    if(!fresh&&g.captions?.[p])return g.captions[p];
    if(!fresh&&p==='wechat'&&g.caption){if(g.seed&&g.caption.title==='周末没走远，在深圳捡了四个瞬间')return {title:'把深圳周末想象成四张照片',body:'冰咖啡、老街、花店，还有傍晚的海边。给虚构主角排了一天的行程。哪张适合做封面？'};return g.caption;}
    const t=context(g),n=g.shots.filter(s=>s.src&&s.picked).length||g.shots.length,video=g.mode==='video';
    const scenes={
      '咖啡馆':['留在窗边的那点光','杯沿吃到一点光，整组都想用这张做封面。'],
      '老街漫步':['拐个弯，街角也有好光','喜欢老街那些没有摆整齐的小东西。'],
      '海边日落':['海风刚好把发梢吹起来','海面从蓝到金，最后一点光留给衣角。'],
      '花店挑花':['一束小花，够拍好几张','这一组最喜欢花和衣服的颜色挨在一起。'],
      '居家日常':['在家也有好光线','窗边的亮面，就够这一组照片用了。'],
      '雨天散步':['雨停之后看街口','路面的反光，把很普通的街角照亮了。'],
      '转身换装':['转个身，换一套穿搭','把换装藏进转身那一下，看看哪套更顺眼。'],
      '人物动作':['一个回头的镜头','动作从慢到快，最喜欢最后那个回头。'],
      '场景切换':['同一个人，走进另一个场景','把两个地点接在同一个脚步上。']
    };
    const lines=scenes[t]||[t,video?'把「'+t+'」做成了一段短片。':'把「'+t+'」收成一组，留了 '+n+' 张。'];
    const intro=lines[variant===1?0:1],title=variant===1?'留哪一帧做封面？':variant===2?t:lines[0];
    if(p==='moments')return {title:'',body:variant===1?'今天这组，最舍不得删哪一张？':variant===2?'今天的'+t+'。':intro};
    if(p==='red')return {title:(variant===1?'封面怎么选｜':video?'短镜头练习｜':'一组照片｜')+title.slice(0,12),body:intro+'\n\n'+(video?'回看时最在意动作接得顺不顺。':'选图时把远景和近景放在了一起。')+'\n\n#'+t.replace(/[^\p{L}\p{N}]/gu,'').slice(0,12)+' #'+(video?'短片创作':'生活图集')+(stamp(g)?' #AI创作':'')};
    if(p==='weibo')return {title:'',body:'#'+t.replace(/#/g,'')+'# '+intro+' '+(variant===2?'把这段留在这里。':'你会选哪一帧？')};
    return {title,body:variant===2?'今天的主题是「'+t+'」。':intro+(video?'':'\n\n你最喜欢第几张？')};
  }
  function published(g,c){const mark=stamp(g);return [c.title,c.body,mark].filter(Boolean).join('\n\n')}
  function videoPrompt(refName,style,scene,change,duration){
    return ['以随附的已授权成年人物参考图为主角，保持五官、发型和年龄一致。',duration+' 秒，竖屏 9:16。'+styles[style].detail,'场景：'+(scene||'自然光下的日常街景')+'。',change?'补充要求：'+change+'。':'','衣着完整，动作自然。保留生成服务的 AI 标识。'].filter(Boolean).join('\n');
  }
  function groupConsent(){return '我已确认素材属于本人或已获授权，真人肖像均已获得本次用途授权。'}
  return {models,provider,videoURL,platforms,styles,videoExamples,stamp,draft,published,videoPrompt,groupConsent};
})();
