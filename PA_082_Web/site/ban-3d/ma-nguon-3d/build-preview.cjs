// Tạo XEM_THU.html: mở thẳng trên máy, không nối Supabase.
const fs=require('fs'),p=require('path'),d=p.join(__dirname,'..');let h=fs.readFileSync(p.join(d,'site/index.html'),'utf8');
const c='<script src="config.js"></script>';if(!h.includes(c))throw Error('Thiếu config.js');
h=h.replace(c,'<script>window.GARDEN_CONFIG={demo:true,url:"",key:""}</script>').replace(/<link rel="preload"[^>]*>\n/,'').replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="site/">').replace(/<title>.*?<\/title>/,'<title>Nhà của PA · Xem thử trên máy</title>');
fs.writeFileSync(p.join(d,'XEM_THU.html'),h);
