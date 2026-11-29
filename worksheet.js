'use strict';

let wordToolsLoading;
function loadWordTools() {
  if (window.docx) return Promise.resolve(window.docx);
  if (!wordToolsLoading) {
    wordToolsLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'vendor/docx/docx.js';
      script.onload = () => resolve(window.docx);
      script.onerror = () => {
        script.remove();
        wordToolsLoading = undefined;
        reject(new Error('Word 导出组件加载失败'));
      };
      document.head.append(script);
    });
  }
  return wordToolsLoading;
}

function makeWorksheet(word, questions, mark) {
  const {Document, Paragraph, TextRun, ImageRun, Footer, PageNumber, Tab, TabStopType, LeaderType} = word;
  const ink = '252525', muted = '565552';
  const font = {ascii:'Arial', hAnsi:'Arial', eastAsia:'Microsoft YaHei'};
  const lineWidth = 9440;
  const children = [];
  const title = '海绵宝宝的乘除法错题练习';

  function writingLine(label) {
    return new Paragraph({
      spacing:{before:200, after:85}, keepNext:label !== '作答',
      tabStops:[{type:TabStopType.LEFT, position:lineWidth, leader:LeaderType.UNDERSCORE}],
      children:[new TextRun({text:label, size:23, color:muted}), new TextRun({children:[new Tab()],color:'B1ADA3'})]
    });
  }

  questions.forEach((q, index) => {
    if (index % 3 === 0) {
      const brand = [];
      if (mark) brand.push(new ImageRun({type:'png',data:mark,transformation:{width:29,height:29},
        altText:{name:'海绵宝宝',title:'海绵宝宝',description:'海绵宝宝头像'}}));
      brand.push(new TextRun({text:'  比奇堡数学俱乐部', size:22, bold:true, color:muted}));
      children.push(new Paragraph({pageBreakBefore:index>0, keepNext:true, spacing:{after:75},children:brand}));
      children.push(new Paragraph({style:'Title',keepNext:true,spacing:{after:95},children:[new TextRun({text:title,bold:true,size:38,color:'000000'})]}));
      children.push(new Paragraph({spacing:{after:180},keepNext:true,children:[
        new TextRun({text:'姓名  ______________      日期  ______________',size:22,color:muted})
      ]}));
    }
    children.push(new Paragraph({keepNext:true,spacing:{before:170,after:55},
      children:[new TextRun({text:(index+1)+'　'+q.title,bold:true,size:28})]}));
    children.push(new Paragraph({keepNext:true,keepLines:true,spacing:{line:340,after:45},
      children:[new TextRun({text:q.text,size:28})]}));
    children.push(writingLine('列式'),writingLine(''),writingLine('作答'));
  });

  const footer = new Footer({children:[new Paragraph({alignment:'right',children:[
    new TextRun({text:'第 ',size:20,color:muted}),
    new TextRun({children:[PageNumber.CURRENT],size:20,color:muted}),
    new TextRun({text:' 页',size:20,color:muted})
  ]})]});
  return new Document({title,creator:'比奇堡数学俱乐部',
    styles:{default:{document:{run:{font,size:26,color:ink},paragraph:{spacing:{line:300,after:0}}}}},
    sections:[{properties:{page:{size:{width:11906,height:16838},
      margin:{top:850,bottom:920,left:1134,right:1134,footer:450,header:450}}},
      footers:{default:footer},children}]
  });
}

async function downloadNotebookWord(entries) {
  if (!entries.length) throw new Error('错题本为空');
  const word = await loadWordTools();
  let mark;
  try {
    const response = await fetch('assets/worksheet-sponge.png');
    if (response.ok) mark = new Uint8Array(await response.arrayBuffer());
  } catch {
    // Local file previews can block asset fetches. The themed title still prints.
  }
  const questions = entries.map(entry=>entry.question);
  const blob = await word.Packer.toBlob(makeWorksheet(word, questions, mark));
  const today = new Date();
  const date = [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = '比奇堡乘除法错题练习-'+date+'.docx';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
