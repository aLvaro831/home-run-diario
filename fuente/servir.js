// Servidor local de prueba
require('http').createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(require('fs').readFileSync(__dirname+'/../publicar/index.html'))}).listen(8140,'127.0.0.1');
