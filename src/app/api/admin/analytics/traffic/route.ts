import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { parseAnalyticsRange } from '@/lib/analytics';

async function admin() { const token=(await cookies()).get('admin_token')?.value; if(!token)return false; try{return (jwt.verify(token,process.env.JWT_SECRET||'ditvi-crochet_admin_jwt_secret_token_2026') as any).role==='ADMIN'}catch{return false} }
export async function GET(req:Request){ if(!(await admin()))return NextResponse.json({error:'Unauthorized'},{status:401}); try{const {start,end}=parseAnalyticsRange(new URL(req.url).searchParams); const sessions=await prisma.analyticsSession.findMany({where:{startedAt:{gte:start,lte:end}},select:{trafficSource:true,deviceType:true}}); const sources=new Map<string,number>(); const devices=new Map<string,number>(); for(const s of sessions as any[]){sources.set(s.trafficSource,(sources.get(s.trafficSource)||0)+1); devices.set(s.deviceType,(devices.get(s.deviceType)||0)+1)} return NextResponse.json({sources:[...sources].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value),devices:[...devices].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value)})}catch(error:any){return NextResponse.json({error:error.message||'Could not load traffic analytics'},{status:400})}}
