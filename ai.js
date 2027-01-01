// Hàm Edge của Vercel: nhận {prompt}, gọi Anthropic API ở chế độ truyền dần (stream) và chuyển tiếp về trình duyệt.
// Edge Function chỉ cần bắt đầu trả lời trong 25 giây, sau đó được phép truyền tiếp tới 300 giây, nên tạo được mọi dạng bài.
export const config={runtime:'edge'};
const J=(o,s)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json'}});
export default async function handler(req){
 if(req.method!=='POST')return J({error:'method'},405);
 const need=process.env.ACCESS_CODE;
 if(need&&(req.headers.get('x-access-code')||'')!==need)return J({error:'bad_code'},401);
 let p;try{p=(await req.json()).prompt}catch(e){return J({error:'bad_request'},400)}
 if(!p||typeof p!=='string'||p.length>30000)return J({error:'bad_prompt'},400);
 let up;
 try{up=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':process.env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:process.env.ANTHROPIC_MODEL||'claude-sonnet-4-6',max_tokens:8000,stream:true,messages:[{role:'user',content:p}]})})}
 catch(e){return J({error:'network'},502)}
 if(!up.ok)return J({error:'upstream'},up.status);
 return new Response(up.body,{headers:{'content-type':'text/event-stream','cache-control':'no-cache'}});
}
