// Structural query client keeps pure reporting rules testable outside Deno.
type SupabaseClient = { from(table: string): any };
export async function allRows(db: SupabaseClient, table: string, owner: string, fields: string, since?: string, until?: string, order = 'id') {
  const rows: any[] = [];
  for (let offset=0;;offset+=1000) {
    let q=db.from(table).select(fields).eq('user_id',owner).order(order).range(offset,offset+999);
    if (since) q=q.gte('created_at',since);
    if (until) q=q.lte('created_at',until);
    const {data,error}=await q; if(error) throw new Error('Falha ao consultar dados.');
    rows.push(...(data ?? [])); if(!data || data.length<1000) return rows;
  }
}
const idFrom = (v: unknown): string|null => typeof v==='string' ? v.match(/\|\s*(\d{9,25})\s*$/)?.[1] ?? null : null;
const nameFrom = (v: unknown): string|null => { if(typeof v!=='string') return null; try {return decodeURIComponent(v.split('|')[0].replace(/\+/g,' ')).trim().replace(/\s+/g,' ').toLowerCase() || null;} catch {return v.split('|')[0].trim().toLowerCase() || null;} };
export function targets(s: any, override: any, fallback: string|null) {
  if(override) return {campaign_id:override.campaign_id, adset_id:override.adset_id ?? null, ad_id:override.ad_id ?? null, campaign_name:null, adset_name:null, ad_name:null};
  const r=s.raw_data ?? {}, t=r.tracking && typeof r.tracking==='object'? r.tracking:r;
  const campaign=idFrom(t.utm_campaign) ?? (String(t.campaign_id ?? '').match(/^\d{9,25}$/)?.[0] ?? s.campaign_id ?? null);
  const meaningful=(v:unknown)=>v!=null && !['','-','null','undefined','organic','organico','orgânico','(not set)'].includes(String(v).trim().toLowerCase());
  const stack: any[]=[r]; let tracked=false;
  while(stack.length){const o=stack.pop(); if(!o || typeof o!=='object')continue; for(const [k,v] of Object.entries(o)){if(['utm_campaign','utm_content','campaign_id','adset_id','ad_id'].includes(k)&&meaningful(v)) tracked=true; if(k==='utm_medium'&&idFrom(v))tracked=true; if(v && typeof v==='object')stack.push(v);}}
  return {campaign_id:campaign ?? (!tracked?fallback:null),adset_id:idFrom(t.utm_medium),ad_id:idFrom(t.utm_content),campaign_name:nameFrom(t.utm_campaign),adset_name:nameFrom(t.utm_medium),ad_name:nameFrom(t.utm_content)};
}
export async function attribution(db: SupabaseClient, owner: string, since: string, until: string) {
  const [sales,overrides,fees,settings,tax] = await Promise.all([
    allRows(db,'sales',owner,'id,created_at,amount,status,platform,raw_data,campaign_id',since,until),
    allRows(db,'manual_sale_attributions',owner,'sale_id,campaign_id,adset_id,ad_id',undefined,undefined,'sale_id'),
    db.from('platform_fees').select('platform,fee_per_sale,fee_per_orderbump').eq('user_id',owner),
    db.from('sales_attribution_settings').select('fallback_campaign_id').eq('user_id',owner).maybeSingle(),
    db.from('investment_tax_settings').select('rate').eq('user_id',owner).maybeSingle()
  ]);
  if([fees,settings,tax].some(r=>r.error)) throw new Error('Falha ao consultar atribuição.');
  const map=new Map(overrides.map(o=>[o.sale_id,o]));
  return {tax:Number(tax.data?.rate ?? 0.12),sales:sales.map(s=>{
    const f=fees.data?.find(f=>f.platform.trim().toLowerCase()===s.platform?.trim().toLowerCase());
    const p=s.raw_data?.product ?? {}; let fee=Number(f?.fee_per_sale ?? 0);
    if(String(p.type).toLowerCase()==='bump') fee=Number(f?.fee_per_orderbump ?? 0)+(Number(s.amount)>Number(p.price ?? 0)? Number(f?.fee_per_sale ?? 0):0);
    return {id:s.id,date:s.created_at,value:Number(s.amount),net:Math.max(0,Number(s.amount)-fee),status:s.status,...targets(s,map.get(s.id),settings.data?.fallback_campaign_id ?? null)};
  })};
}
export function financials(entity: any, spend: number, attr: Awaited<ReturnType<typeof attribution>>, level: 'campaign'|'adset'|'ad'): any {
  const key=level==='campaign'?'campaign_id':level==='adset'?'adset_id':'ad_id', nk=level==='campaign'?'campaign_name':level==='adset'?'adset_name':'ad_name';
  const ss=attr.sales.filter(s=>['approved','paid'].includes(s.status) && (s[key]===entity.id || (!s[key] && s[nk]===nameFrom(entity.name))));
  const revenue=ss.reduce((a,s)=>a+s.net,0), spent=Math.round(spend*(1+attr.tax)*100)/100;
  const metrics={currency:'BRL',spent,sales:ss.length,revenue:Math.round(revenue*100)/100,profit:Math.round((revenue-spent)*100)/100,cpa:ss.length?spent/ss.length:null,roi:spent>0?revenue/spent:null};
  if(level==='ad')return {id:entity.id,name:entity.name,status:entity.status,account_id:entity.account_id,adset_id:entity.adset_id,campaign_id:entity.campaign_id,...metrics};
  return {id:entity.id,name:entity.name,status:entity.status,account_id:entity.account_id,campaign_id:level==='campaign'?entity.id:entity.campaign_id,daily_budget:entity.daily_budget?Number(entity.daily_budget)/100:null,budget_type:entity.daily_budget?'daily':entity.lifetime_budget?'lifetime':'campaign',...metrics};
}
