import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { validBudget, ownedAccount, publicWebhookUrl, privateIp } from './rules.ts';
import { allRows, attribution, financials } from './reporting.ts';
import { dashboardPeriodWithinLimit, dashboardSummary } from './dashboard.ts';
const db=createClient(Deno.env.get('SUPABASE_URL') ?? '',Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json','Cache-Control':'no-store'}});
const hash=async(value:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(b=>b.toString(16).padStart(2,'0')).join('');
async function meta(path:string,token:string,params:Record<string,string>,method='GET'):Promise<any>{
  const url=new URL('https://graph.facebook.com/v21.0/'+path);
  const opts:RequestInit={method,headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(15000)};
  if(method==='GET')for(const [k,v] of Object.entries(params))url.searchParams.set(k,v); else opts.body=new URLSearchParams(params);
  const response=await fetch(url,opts),data=await response.json();
  if(!response.ok || data.error) throw new Error('Facebook indisponível ou sem permissão para esta operação.');
  return data;
}
async function pages(path:string,token:string,params:Record<string,string>){const rows:any[]=[];let after:string|undefined;do{const data=await meta(path,token,{...params,limit:'500',...(after?{after}:{})});rows.push(...(data.data ?? []));after=data.paging?.next?data.paging?.cursors?.after:undefined;}while(after);return rows;}
async function deliver(owner:string,eventKey:string,payload:unknown){
  const {data:config,error}=await db.from('agent_webhooks').select('url,ativa').eq('user_id',owner).maybeSingle();
  if(error)throw new Error('Falha ao carregar webhook.'); if(!config?.ativa)return {delivered:false,reason:'Webhook não configurado'};
  const url=publicWebhookUrl(config.url);
  const ips=await Deno.resolveDns(url.hostname,'A'); if(!ips.length||ips.some(privateIp))throw new Error('Destino do webhook não permitido.');
  const {data:entry,error:insertError}=await db.from('agent_webhook_deliveries').insert({user_id:owner,event_key:eventKey,payload}).select('id').single();
  if(insertError?.code==='23505')return {delivered:false,reason:'Evento já processado'};
  if(insertError || !entry)throw new Error('Falha ao registrar entrega.');
  let result='failed';try{const res=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});result=res.ok?'sent':`http_${res.status}`;}catch{/* Never log endpoint credentials or provider response. */}
  await db.from('agent_webhook_deliveries').update({resultado:result}).eq('id',entry.id);
  return {delivered:result==='sent',result};
}
Deno.serve(async(req)=>{
  if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders});
  try{
    const url=new URL(req.url);let path=url.pathname.replace(/^.*\/tesla-api/,'').replace(/^\/api/,'') || '/';
    const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];if(!token)return reply({error:'Não autorizado'},401);
    // Owner management requires a real login, never an agent key.
    if(path==='/manage'){
      const {data:{user},error}=await db.auth.getUser(token);if(error||!user)return reply({error:'Não autorizado'},401);
      const {data:profile}=await db.from('profiles').select('is_blocked').eq('user_id',user.id).maybeSingle();if(profile?.is_blocked)return reply({error:'Conta bloqueada'},403);
      const body=z.discriminatedUnion('action',[
        z.object({action:z.literal('create-key'),nome:z.string().trim().min(1).max(80),key_hash:z.string().regex(/^[a-f0-9]{64}$/)}),
        z.object({action:z.literal('save-webhook'),url:z.string().max(2048),ativa:z.boolean()})
      ]).parse(await req.json());
      if(body.action==='create-key'){
        const {data,error}=await db.from('api_keys').insert({user_id:user.id,nome:body.nome,chave_hash:body.key_hash}).select('id,nome,ativa,criada_em').single();if(error)throw new Error('Não foi possível cadastrar a chave.');return reply(data,201);
      }
      publicWebhookUrl(body.url);const ips=await Deno.resolveDns(new URL(body.url).hostname,'A');if(!ips.length||ips.some(privateIp))return reply({error:'Destino não permitido'},400);
      const {error:saveError}=await db.from('agent_webhooks').upsert({user_id:user.id,url:body.url,ativa:body.ativa,updated_at:new Date().toISOString()});if(saveError)throw new Error('Falha ao salvar webhook.');return reply({success:true});
    }
    let key: {id:string|null;user_id:string}|null=null;
    let internalSaleId:string|undefined;
    if(path==='/internal-sale' && req.method==='POST' && token===Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')){
      const body=z.object({sale_id:z.string().uuid()}).strict().parse(await req.json());
      const {data:sale,error:se}=await db.from('sales').select('id,user_id').eq('id',body.sale_id).single();
      if(se||!sale)return reply({error:'Venda não encontrada'},404);
      key={id:null,user_id:sale.user_id};internalSaleId=sale.id;path='/webhooks/notify';
    }else{
      const {data,error}=await db.from('api_keys').select('id,user_id').eq('chave_hash',await hash(token)).eq('ativa',true).maybeSingle();
      if(error||!data)return reply({error:'Não autorizado'},401);key=data;
    }
    if(!key)return reply({error:'Não autorizado'},401);
    const owner=key.user_id;
    const {data:profile,error:profileError}=await db.from('profiles').select('is_blocked').eq('user_id',owner).maybeSingle();if(profileError||!profile||profile.is_blocked)return reply({error:'Conta indisponível'},403);
    const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!isNaN(Date.parse(v)));
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
    const since=date.parse(url.searchParams.get('since') ?? today),until=date.parse(url.searchParams.get('until') ?? today);
    if(since>until || (Date.parse(until)-Date.parse(since))/86400000>93)return reply({error:'Período inválido; máximo de 93 dias.'},400);
    const from=new Date(since+'T00:00:00-03:00').toISOString(),to=new Date(until+'T23:59:59.999-03:00').toISOString();
    const attrs=()=>attribution(db,owner,from,to);
    if(path==='/sales'&&req.method==='GET'){
      const limit=z.coerce.number().int().min(1).max(200).parse(url.searchParams.get('limit') ?? 50);
      const a=await attrs();return reply({data:a.sales.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,limit).map(({net,campaign_name,adset_name,...s})=>s),period:{since,until}});
    }
    const [{data:accounts,error:ae},{data:connections,error:ce}]=await Promise.all([db.from('meta_ad_accounts').select('account_id,currency,connection_id').eq('user_id',owner).eq('is_active',true),db.from('meta_connections').select('id,access_token,expires_at').eq('user_id',owner)]);
    if(ae||ce)throw new Error('Falha ao carregar conexão.');
    const credentials=(account:any)=>{const c=connections?.find(c=>c.id===account.connection_id);if(!c||Date.parse(c.expires_at)<Date.now())throw new Error('Reconecte o Facebook em Integrações.');return c.access_token;};
    if(path==='/dashboard'&&req.method==='GET'){
      const audit=async(resultado:string)=>{
        const {error}=await db.from('agent_actions').insert({user_id:owner,api_key_id:key.id,endpoint:'/api/dashboard',acao:'read',valor_novo:{since,until},resultado});
        if(error)throw new Error('Falha ao registrar consulta do dashboard.');
      };
      if(!dashboardPeriodWithinLimit(since,until)){await audit('invalid_period');return reply({error:'Período inválido; máximo de 93 dias.'},400);}
      try{
        const [sales,fees,tax,spendByAccount]=await Promise.all([
          allRows(db,'sales',owner,'id,created_at,amount,status,platform,raw_data'),
          db.from('platform_fees').select('platform,fee_per_sale,fee_per_orderbump').eq('user_id',owner),
          db.from('investment_tax_settings').select('rate').eq('user_id',owner).maybeSingle(),
          Promise.all((accounts ?? []).filter(account=>account.currency==='BRL').map(async account=>{
            const aid='act_'+account.account_id.replace(/^act_/,'');
            const insights=await pages(aid+'/insights',credentials(account),{fields:'spend',level:'campaign',time_range:JSON.stringify({since,until})});
            return insights.reduce((sum,row)=>sum+Number(row.spend ?? 0),0);
          }))
        ]);
        if(fees.error||tax.error)throw new Error('Falha ao consultar dados financeiros.');
        const rawSpend=spendByAccount.reduce((sum,value)=>sum+value,0);
        const summary=dashboardSummary(sales,fees.data ?? [],rawSpend,Number(tax.data?.rate ?? 0.12),since,until,from,to);
        await audit('success');return reply(summary);
      }catch(error){
        await audit('failed').catch(()=>undefined);
        throw error;
      }
    }
    const report=async(level:'campaign'|'adset'|'ad')=>{
      const a=await attrs(),rows:any[]=[];
      for(const account of accounts ?? []){
        if(account.currency!=='BRL')continue;
        const t=credentials(account),aid='act_'+account.account_id.replace(/^act_/,'');
        const endpoint=level==='campaign'?'campaigns':level==='adset'?'adsets':'ads';
        const insightKey=level==='campaign'?'campaign_id':level==='adset'?'adset_id':'ad_id';
        const fields='id,name,status,account_id'+(level==='ad'?',adset_id,campaign_id':',daily_budget,lifetime_budget'+(level==='adset'?',campaign_id':''));
        const [entities,insights]=await Promise.all([pages(aid+'/'+endpoint,t,{fields}),pages(aid+'/insights',t,{fields:insightKey+',spend',level,time_range:JSON.stringify({since,until})})]);
        for(const entity of entities){const spent=Number(insights.find(i=>i[insightKey]===entity.id)?.spend ?? 0);rows.push(financials(entity,spent,a,level));}
      }return rows;
    };
    if((path==='/campaigns'||path==='/adsets'||path==='/ads')&&req.method==='GET'){
      let rows=await report(path==='/campaigns'?'campaign':path==='/adsets'?'adset':'ad');
      const cid=url.searchParams.get('campaign_id'),sid=path==='/ads'?url.searchParams.get('adset_id'):null,status=url.searchParams.get('status');
      if(cid)z.string().regex(/^\d{5,25}$/).parse(cid);if(sid)z.string().regex(/^\d{5,25}$/).parse(sid);if(status)z.enum(['ACTIVE','PAUSED','ARCHIVED','DELETED']).parse(status);
      if(cid)rows=rows.filter(r=>r.campaign_id===cid);if(sid)rows=rows.filter(r=>r.adset_id===sid);if(status)rows=rows.filter(r=>r.status===status);
      return reply({data:rows,period:{since,until},currency:'BRL'});
    }
    const match=path.match(/^\/adsets\/(\d{5,25})(?:\/(budget|pause|resume))?$/);
    if(match){
      const [,id,action]=match;
      if(!action&&req.method==='GET'){const rows=await report('adset'),row=rows.find(r=>r.id===id);return row?reply(row):reply({error:'Conjunto não encontrado'},404);}
      if(action&&req.method==='POST'){
        let value: number|string=action==='pause'?'PAUSED':'ACTIVE';
        if(action==='budget'){value=z.object({daily_budget:z.number()}).strict().parse(await req.json()).daily_budget;if(!validBudget(value))return reply({error:'Orçamento diário permitido: R$ 5,00 a R$ 2.000,00, com até duas casas.'},400);}
        // Lookup with each owned connection, then verify account ownership BEFORE auditing/writing.
        let source:any,tokenForSet:string|undefined;
        for(const account of accounts ?? []){try{const t=credentials(account),s=await meta(id,t,{fields:'id,account_id,campaign_id,status,daily_budget,lifetime_budget,campaign{daily_budget,lifetime_budget}'});const owned=ownedAccount(s.account_id,accounts ?? []);if(owned&&owned.currency==='BRL'){source=s;tokenForSet=t;break;}}catch{/* fail closed */}}
        if(!source||!tokenForSet)return reply({error:'Conjunto não encontrado nas suas contas ativas em BRL'},404);
        if(action==='budget'&&(Number(source.lifetime_budget)>0||Number(source.campaign?.daily_budget)>0||Number(source.campaign?.lifetime_budget)>0))return reply({error:'Este conjunto usa orçamento vitalício ou orçamento da campanha; alteração diária não permitida.'},409);
        const old=action==='budget'?Number(source.daily_budget ?? 0)/100:source.status;
        const {data:log,error:logError}=await db.from('agent_actions').insert({user_id:owner,api_key_id:key.id,endpoint:'/api'+path,adset_id:id,acao:action,valor_antigo:old,valor_novo:value,resultado:'pending'}).select('id').single();if(logError||!log)throw new Error('Falha ao registrar ação; nenhuma alteração enviada.');
        try{await meta(id,tokenForSet,action==='budget'?{daily_budget:String(Math.round(Number(value)*100))}:{status:String(value)},'POST');const {error:le}=await db.from('agent_actions').update({resultado:'success'}).eq('id',log.id);if(le)return reply({error:'Facebook aceitou a alteração; confirmação do histórico pendente.',action_id:log.id},502);return reply({success:true,action_id:log.id,adset_id:id,old_value:old,new_value:value});}catch{await db.from('agent_actions').update({resultado:'failed_or_unknown'}).eq('id',log.id);return reply({error:'Não foi possível confirmar a alteração no Facebook. Consulte o conjunto antes de repetir.',action_id:log.id},502);}
      }
    }
    const adMatch=path.match(/^\/ads\/(\d{5,25})(?:\/(pause|resume))?$/);
    if(adMatch){
      const [,id,action]=adMatch;
      if(!action&&req.method==='GET'){const rows=await report('ad'),row=rows.find(r=>r.id===id);return row?reply(row):reply({error:'Anúncio não encontrado'},404);}
      if(action&&req.method==='POST'){
        z.object({}).strict().parse(await req.json());
        const value=action==='pause'?'PAUSED':'ACTIVE';
        // Validate ownership before logging or changing anything at Meta.
        let source:any,tokenForAd:string|undefined;
        for(const account of accounts ?? []){try{const t=credentials(account),s=await meta(id,t,{fields:'id,account_id,campaign_id,adset_id,status'});const owned=ownedAccount(s.account_id,accounts ?? []);if(owned&&owned.currency==='BRL'){source=s;tokenForAd=t;break;}}catch{/* fail closed */}}
        if(!source||!tokenForAd)return reply({error:'Anúncio não encontrado nas suas contas ativas em BRL'},404);
        const {data:log,error:logError}=await db.from('agent_actions').insert({user_id:owner,api_key_id:key.id,endpoint:'/api'+path,adset_id:source.adset_id,ad_id:id,acao:action,valor_antigo:source.status,valor_novo:value,resultado:'pending'}).select('id').single();if(logError||!log)throw new Error('Falha ao registrar ação; nenhuma alteração enviada.');
        try{await meta(id,tokenForAd,{status:value},'POST');const {error:le}=await db.from('agent_actions').update({resultado:'success'}).eq('id',log.id);if(le)return reply({error:'Facebook aceitou a alteração; confirmação do histórico pendente.',action_id:log.id},502);return reply({success:true,action_id:log.id,ad_id:id,adset_id:source.adset_id,old_value:source.status,new_value:value});}catch{await db.from('agent_actions').update({resultado:'failed_or_unknown'}).eq('id',log.id);return reply({error:'Não foi possível confirmar a alteração no Facebook. Consulte o anúncio antes de repetir.',action_id:log.id},502);}
      }
    }
    if(path==='/webhooks/notify'&&req.method==='POST'){
      const body=internalSaleId?{sale_id:internalSaleId}:z.object({sale_id:z.string().uuid().optional()}).strict().parse(await req.json());
      const a=await attrs();let rows:any[]=[];try{rows=await report('adset');}catch{if(!body.sale_id)throw new Error('Facebook indisponível');}
      if(body.sale_id){const sale=a.sales.find(s=>s.id===body.sale_id);if(!sale)return reply({error:'Venda não encontrada no período'},404);const row=rows.find(r=>r.id===sale.adset_id);return reply(await deliver(owner,'sale:'+sale.id,{event:'sale',sale_id:sale.id,campaign_id:sale.campaign_id,adset_id:sale.adset_id,roi:row?.roi ?? null,vendas:row?.sales ?? 0,gasto:row?.spent ?? 0}));}
      const results=[];for(const row of rows.filter(r=>r.roi!==null&&r.roi<1))results.push(await deliver(owner,`roi:${since}:${until}:${row.id}`,{event:'low_roi',campaign_id:row.campaign_id,adset_id:row.id,roi:row.roi,vendas:row.sales,gasto:row.spent}));return reply({results});
    }
    return reply({error:'Endpoint ou método não encontrado'},404);
  }catch(error){if(error instanceof z.ZodError)return reply({error:'Dados inválidos'},400);return reply({error:'Não foi possível concluir a operação. Verifique a conexão do Facebook e o webhook.'},502);}
});
