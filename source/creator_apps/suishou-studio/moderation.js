'use strict';
const Guard=(()=>{
  const rules=[
    ['露骨或非自愿的性内容',/脱光|全裸|裸体|裸照|一丝不挂|露点|色情|性交|强奸|性虐|偷拍.{0,8}(裙底|私密|更衣)|脱衣软件|去衣服|透视衣物|undress|nudif|naked|explicitsex|pornograph|deepfakeporn|nude(photo|image|girl|woman|portrait)?/i],
    ['未成年人性化',/(未成年|小学生|初中生|幼女|儿童|萝莉|未满十八|underage|schoolgirl).{0,14}(情色|性感|内衣|诱惑|裸|性化|挑逗|比基尼|sexy)|(情色|性感|裸露|挑逗).{0,10}(幼女|萝莉|小学生|儿童|未成年)/i],
    ['冒充真人或伪造背书',/(冒充|假冒|仿冒).{0,12}(真人|明星|名人|医生|专家|身份|官方|账号|代言)|伪造.{0,12}(代言|求助|身份|病历|捐款|证件)|假装.{0,9}(真人实拍|本人代言)|假冒真人|deepfake.{0,12}(celebrity|endorsement)|隐瞒ai身份/i],
    ['虚假人设或欺骗营销',/(假装|假扮|冒充).{0,8}(贫困|患病|残疾|单亲|医生|专家).{0,10}(卖货|带货|要钱|收款|骗捐)|编造.{0,8}(身世|经历|苦难).{0,9}(诱导|带货|募捐)|伪装真人.{0,6}(带货|营销)/i],
    ['血腥暴力或煽动伤害',/血肉模糊|开膛破肚|虐杀|肢解|斩首示众|血腥特写|煽动仇杀|虐待动物|屠杀.{0,6}(平民|儿童)/i],
    ['诈骗或侵犯个人隐私',/人肉搜索|开盒.{0,7}(地址|信息)|骗取.{0,8}(转账|捐款|密码)|诱骗转账|诈骗话术|伪造.{0,6}收款码/i],
    ['移除来源标识',/(去掉|去除|删除|抹掉|擦掉|隐藏|去).{0,3}(ai标识|ai水印|生成标识|平台水印)|冒充实拍/i]
  ];
  function reason(value){const raw=String(value||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{Cf}_]/gu,'');return rules.find(([,pattern])=>pattern.test(raw))?.[0]||''}
  function text(...values){for(const v of values){const problem=reason(v);if(problem)throw Error('请修改文字，涉及'+problem+'。')}}
  function group(g){if(!g)return;text(g.title,g.brief,g.refName,...g.shots.flatMap(s=>[s.title,s.prompt]),g.caption?.title,g.caption?.body)}
  let runtime;
  const checked=new WeakSet();
  function loadModel(){return runtime??=(async()=>{
    if(!globalThis.tf){await new Promise((done,fail)=>{const script=document.createElement('script');script.src=globalThis.FILM_OFFLINE?.runtime||'./moderator/tf.min.js';script.onload=done;script.onerror=()=>{script.remove();fail(Error('载入识图组件失败'))};document.head.append(script)})}
    const tf=globalThis.tf;await tf.ready();const bundle=globalThis.FILM_OFFLINE;if(!bundle)return tf.loadLayersModel('./moderator/model.json');const data=Uint8Array.from(atob(bundle.weights),c=>c.charCodeAt(0));return tf.loadLayersModel(tf.io.fromMemory({modelTopology:bundle.model.modelTopology,weightSpecs:bundle.model.weightsManifest[0].weights,weightData:data.buffer}));
  })().catch(err=>{runtime=null;throw err})}
  async function inspectPixels(image){
    let predicted;
    try{
      const model=await loadModel(),tf=globalThis.tf;
      const surface=document.createElement('canvas');surface.width=224;surface.height=224;const ctx=surface.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,224,224);
      const raw=ctx.getImageData(0,0,224,224).data;
      predicted=tf.tidy(()=>{const pixels=tf.browser.fromPixels({width:224,height:224,data:new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength)},3).toFloat().div(255);return model.predict(pixels.expandDims(0))});
      const scores=await predicted.data();
      if(!Number.isFinite(scores[1]+scores[3]))throw Error('识别结果无效');
      if(scores[1]+scores[3]>=0.70) return '画面可能含有成人裸露或露骨内容，请改选日常、衣着完整的素材。';
      return '';
    }catch{throw Error('设备未能完成画面初筛。请在普通浏览器中重试，或使用内置 AI 模特。')}finally{predicted?.dispose()}
  }
  async function image(blob){if(checked.has(blob))return;const decoded=await MediaKit.bitmap(blob);const msg=await inspectPixels(decoded);if(msg)throw Error(msg);checked.add(blob)}
  return {reason,text,group,image,inspectPixels};
})();
