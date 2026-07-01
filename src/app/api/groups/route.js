import { prisma } from "@/lib/prisma";

export async function POST(req) {
  try {
    const { institution_id, name, invite_code } = await req.json();
    if (!institution_id || !name || !invite_code) return new Response("Missing fields", { status: 400 });

    const newGrup = await prisma.groups.create({
      data: { 
        institution_id: parseInt(institution_id), 
        name, 
        invite_code 
      },
    });

    return new Response(JSON.stringify(newGrup), { status: 200 });
  } catch (err) {
    if (err.code === 'P2002') {
      return new Response("Kode invitation sudah dipakai", { status: 409 });
    }
    return new Response(err.message, { status: 500 });
  }
}

