import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

async function isAdmin(){const token=(await cookies()).get('admin_token')?.value;if(!token)return false;try{return (jwt.verify(token,process.env.JWT_SECRET||'ditvi-crochet_admin_jwt_secret_token_2026') as any).role==='ADMIN'}catch{return false}}
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){if(!(await isAdmin()))return NextResponse.json({error:'Unauthorized'},{status:401});try{const {id}=await params;const visitor=await prisma.analyticsVisitor.findUnique({where:{id},include:{analytics_sessions:{orderBy:{startedAt:'asc'}},analytics_page_views:{orderBy:{viewedAt:'asc'}},analytics_events:{orderBy:{occurredAt:'asc'}}}});if(!visitor)return NextResponse.json({error:'Visitor not found'},{status:404});return NextResponse.json({visitor})}catch(error:any){return NextResponse.json({error:error.message||'Could not load visitor activity'},{status:400})}}
