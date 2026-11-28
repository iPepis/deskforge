const fs=require('fs');
const gen=fs.readFileSync('gen.js','utf8');
fs.writeFileSync('index.html',fs.readFileSync('index.src.html','utf8').replace('/*GEN*/',()=>gen));
