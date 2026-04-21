import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { neon } from '@neondatabase/serverless';

export async function GET() {
  try {
    const url = process.env.DATABASE_URL;
    let users = 'Not tested';
    
    try {
      const u = await prisma.user.findMany({ take: 1 });
      users = `Found ${u.length} users`;
    } catch(e: any) {
      users = `Error: ${e.message}`;
    }
    
    let neonHttpResult = 'Not tested';
    try {
      const sql = neon(url!);
      const res = await sql`SELECT 1 as test`;
      neonHttpResult = `Success: ${JSON.stringify(res)}`;
    } catch(e: any) {
      neonHttpResult = `Error: ${e.message}`;
    }
    
    return NextResponse.json({
      databaseUrlExists: !!url,
      databaseUrlLength: url?.length || 0,
      databaseUrlPrefix: url ? url.substring(0, 15) : 'null',
      prismaResult: users,
      neonHttpResult,
    });
  } catch(e: any) {
    return NextResponse.json({ msg: e.message }, { status: 500 });
  }
}
