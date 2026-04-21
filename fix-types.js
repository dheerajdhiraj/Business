const fs=require('fs');
const path=require('path');

function walk(dir){
  let results=[];
  const list=fs.readdirSync(dir);
  list.forEach(file=>{
    file=path.resolve(dir,file);
    const stat=fs.statSync(file);
    if(stat && stat.isDirectory()) results=results.concat(walk(file));
    else if(file.endsWith('route.ts')) results.push(file);
  });
  return results;
}

const files = walk('c:/Users/DHIRAJ/Desktop/FSDL project/My Business-Nepal/src/app/api');
files.forEach(file=>{
  let content = fs.readFileSync(file, 'utf8');
  if(content.includes('request: Request')) {
    content = content.replace(/request: Request/g, 'request: NextRequest');
    if(!content.includes('import { NextRequest')) {
      content = content.replace(/import { NextResponse } from 'next\/server';/g, "import { NextRequest, NextResponse } from 'next/server';");
    }
    fs.writeFileSync(file, content);
    console.log('Updated ' + file);
  }
});
