import { prisma } from "@/lib/prisma";

export async function POST(req) {
  try {
    const { name } = await req.json();
    if (!name) return new Response("Name required", { status: 400 });

    const newInst = await prisma.institutions.create({
      data: { name },
    });

    return new Response(JSON.stringify(newInst), { status: 200 });
  } catch (err) {
    return new Response(err.message, { status: 500 });
  }
}

