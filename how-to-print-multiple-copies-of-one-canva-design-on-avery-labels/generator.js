(() => {
  const root = document.getElementById('sheet-tool');
  const $ = id => document.getElementById(id);
  // US Letter coordinates in points, measured from top left.
  const product = {
    5160: {cols:3, rows:10, w:189, h:72, left:13.5, top:36, dx:198, dy:72, proof:'address-labels'},
    5163: {cols:2, rows:5, w:288, h:144, left:11.25, top:36, dx:301.5, dy:144, proof:'5163-8163'},
    22806:{cols:3, rows:4, w:144, h:144, left:45, top:45, dx:189, dy:186, proof:'22806'},
    22807:{cols:3, rows:4, w:144, h:144, left:45, top:45, dx:189, dy:186, proof:'22807', round:true}
  };
  const sheet = $('sheet'), tile = $('tile'), file = $('artwork');
  const model = $('product'), first = $('first'), count = $('copies'), save = $('make-pdf');
  const config = () => product[model.value];
  let source, sample = true, version = 0, busy = false, loading = false;
  function sampleArt() {
    const c = document.createElement('canvas');
    c.width = c.height = 1200;
    const g = c.getContext('2d');
    g.fillStyle = '#fff1cb'; g.fillRect(0,0,1200,1200);
    g.textAlign = 'center'; g.fillStyle = '#255339';
    g.font = 'bold 56px Arial'; g.fillText('G R O V E    0 7',600,347);
    g.font = 'italic bold 218px Georgia, serif'; g.fillText('Lemon',600,615);
    g.font = 'bold 78px Georgia, serif'; g.fillText('Marmalade',600,730);
    g.fillStyle = '#95501c'; g.font = 'bold 48px Arial'; g.fillText('SMALL BATCH',600,900);
    return c;
  }
  function positions() {
    const p = config();
    return Array.from({length:p.cols*p.rows},(_,i)=>({
      x:p.left+(i%p.cols)*p.dx, y:p.top+Math.floor(i/p.cols)*p.dy
    }));
  }
  function options(el,n,selected) {
    el.replaceChildren(...Array.from({length:n},(_,i)=>new Option(String(i+1),String(i+1))));
    el.value=String(Math.min(n,selected));
  }
  function setProduct() {
    const p=config(), total=p.cols*p.rows;
    options(first,total,1); options(count,total,total);
    $('proof-link').href='/downloads/avery-'+p.proof+'-alignment.pdf';
    center();
  }
  function center() {
    $('zoom').value=100; $('horizontal').value=$('vertical').value=0;
    $('fit').value='contain';
    paint();
  }
  function paint() {
    const p=config(), factor=6;
    tile.width=p.w*factor; tile.height=p.h*factor;
    const g=tile.getContext('2d');
    if(p.round) {
      g.beginPath(); g.arc(tile.width/2,tile.height/2,tile.width/2,0,Math.PI*2); g.clip();
    }
    g.fillStyle='#fff';g.fillRect(0,0,tile.width,tile.height);
    const fit=$('fit').value==='contain'? Math.min:Math.max;
    const scale=fit(p.w/source.width,p.h/source.height)*Number($('zoom').value)/100;
    const w=source.width*scale, h=source.height*scale;
    const x=(p.w-w)/2+p.w*Number($('horizontal').value)/100;
    const y=(p.h-h)/2+p.h*Number($('vertical').value)/100;
    g.imageSmoothingQuality='high';
    g.drawImage(source,x*factor,y*factor,w*factor,h*factor);
    for(const key of ['zoom','horizontal','vertical']) $(key+'-value').textContent=$(key).value+'%';
    const ppi=Math.floor(72/scale+1e-6);
    $('quality').classList.toggle('caution',ppi<300);
    $('quality').textContent=(ppi<300?'Low resolution · ':'')+ppi+' ppi at this size. '+(ppi<300?'Zoom out or use a larger image for sharper text.':'The source meets the 300 ppi target.');
    const cropped=x<-.01||y<-.01||x+w>p.w+.01||y+h>p.h+.01;
    $('cut-note').textContent=(p.round?'The circle trims the corners. ':'')+(cropped?'Some artwork extends outside the label. Check the preview.':'White areas stay blank on white stock.');
    drawSheet();
  }
  function drawSheet() {
    const p=config(),start=Number(first.value),end=start+Number(count.value)-1;
    const g=sheet.getContext('2d');
    g.setTransform(2,0,0,2,0,0);g.fillStyle='white';g.fillRect(0,0,612,792);
    positions().forEach(({x,y},i)=>{
      const used=i+1>=start&&i+1<=end;
      if(used) g.drawImage(tile,x,y,p.w,p.h);
      g.beginPath();
      if(p.round)g.arc(x+p.w/2,y+p.h/2,p.w/2,0,2*Math.PI);
      else g.rect(x,y,p.w,p.h);
      g.strokeStyle=used?'#627e6e':'#b3bdba';g.lineWidth=1;g.stroke();
      if(!used){g.fillStyle='#64746a';g.font='18px Arial';g.textAlign='center';g.fillText(String(i+1),x+p.w/2,y+p.h/2+6)}
    });
    $('range-note').textContent='Avery '+model.value+' · '+count.value+' of '+(p.cols*p.rows)+' · '+(start===end?'Position '+start:'Positions '+start+'–'+end);
    save.disabled=busy||loading||!source;
  }
  model.onchange=setProduct;
  first.onchange=()=>{
    const n=positions().length-Number(first.value)+1;
    options(count,n,Number(count.value)===count.options.length?n:Number(count.value));
    drawSheet();
  };
  count.onchange=drawSheet;
  for(const key of ['fit','zoom','horizontal','vertical']) $(key).oninput=paint;
  $('center-art').onclick=center;
  function replace(img,isSample) {
    if(source && source.close)source.close();
    source=img;sample=isSample;loading=false;
    $('source-info').textContent=(sample?'Sample design':'Your image')+' · '+source.width+' × '+source.height+' px';
    $('error').textContent='';center();
  }
  $('sample-art').onclick=()=>{version++;file.value='';replace(sampleArt(),true)};
  file.onchange=async()=>{
    const f=file.files[0]; if(!f)return;
    const token=++version;
    loading=true;save.disabled=true;$('error').textContent='';
    try {
      if(f.size>20*1024*1024)throw Error('Choose a PNG or JPG under 20 MB.');
      const b=new Uint8Array(await f.slice(0,8).arrayBuffer());
      if(!(b[0]===255&&b[1]===216&&b[2]===255)&&b.join()!=='137,80,78,71,13,10,26,10')throw Error('Choose a PNG or JPG of one design. Export the original page from Canva first.');
      const img=await createImageBitmap(f);
      if(token!==version){img.close();return}
      if(img.width*img.height>40000000){img.close();throw Error('Use an image smaller than 40 megapixels.')}
      replace(img,false);
    } catch(err) {
      if(token!==version)return;
      loading=false;file.value='';save.disabled=true;
      $('error').textContent=(err.name==='Error'?err.message:'Could not decode this file. Choose another PNG or JPG.')+' Previous preview shown. Choose a new file or use the sample.';
      loading=true;
    }
  };
  // Store one RGB image and reference it at each selected position. No preview marks.
  async function pdf() {
    const p=config(),start=Number(first.value)-1, n=Number(count.value);
    const width=tile.width,height=tile.height;
    const data=tile.getContext('2d').getImageData(0,0,width,height).data;
    const rgb=new Uint8Array(width*height*3);
    for(let i=0,j=0;i<data.length;i+=4){
      const a=data[i+3]/255;
      for(let k=0;k<3;k++)rgb[j++]=Math.round(data[i+k]*a+255*(1-a));
    }
    const commands=positions().slice(start,start+n).map(({x,y})=>
      'q '+p.w+' 0 0 '+p.h+' '+x+' '+(792-y-p.h)+' cm /Art Do Q\n').join('');
    const compress=typeof CompressionStream!=='undefined';
    const bytes=compress?await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer():rgb;
    const parts=[],offsets=[0];let length=0;
    function add(v){parts.push(v);length+=typeof v==='string'?v.length:v.byteLength}
    function obj(id,body){offsets.push(length);add(id+' 0 obj\n'+body+'\nendobj\n')}
    add('%PDF-1.4\n');
    obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
    obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Art 5 0 R >> >> /Contents 4 0 R >>');
    obj(4,'<< /Length '+commands.length+' >>\nstream\n'+commands+'endstream');
    offsets.push(length);
    add('5 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /BitsPerComponent 8 /ColorSpace /DeviceRGB '+(compress?'/Filter /FlateDecode ':'')+'/Length '+bytes.byteLength+' >>\nstream\n');
    add(bytes);add('\nendstream\nendobj\n');
    const xref=length;
    add('xref\n0 6\n0000000000 65535 f \n');
    offsets.slice(1).forEach(pos=>add(String(pos).padStart(10,'0')+' 00000 n \n'));
    add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    return new Blob(parts,{type:'application/pdf'});
  }
  save.onclick=async()=>{
    busy=true;save.disabled=true;
    const a=document.createElement('a');
    a.download='avery-'+model.value+'-'+count.value+'-copies'+(sample?'-sample':'')+'.pdf';
    try{
      a.href=URL.createObjectURL(await pdf());a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    }catch{ $('error').textContent='Could not create the PDF. Try a smaller image or reload the page.' }
    finally{busy=false;save.disabled=loading}
  };
  source=sampleArt();setProduct();root.hidden=false;
})();
