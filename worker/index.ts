import html from "../index.html";
import {board} from "./board";
export default {
 async fetch(request:Request,env:{DB:D1Database}){
  const path=new URL(request.url).pathname
  if(path==="/api/scores"&&env.DB)return board(request,env.DB)
  if(path==="/"||path==="/index.html"||path==="/SvaraBeat.html")return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8","Permissions-Policy":"microphone=(self)","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff",...(path==="/SvaraBeat.html"?{"Content-Disposition":"attachment; filename=SvaraBeat.html"}:{})}})
  return new Response("Not found",{status:404})
 }
}
