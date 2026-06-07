import { withPrismaRetry } from "@/lib/prisma";
import InstitusiClient from "./InstitusiClient";

export const dynamic = "force-dynamic";

export default async function InstitusiPage() {
  let institutions = [];
  let totalInstitusi = 0;
  let totalGrup = 0;
  let totalUser = 0;

  try {
    institutions = await withPrismaRetry((db) => db.institutions.findMany({
      include: {
        groups: {
          include: {
            users: {
              select: { id: true, name: true, email: true, role: true }
            },
            _count: {
              select: { users: true }
            }
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      }
    }));

    totalInstitusi = await withPrismaRetry((db) => db.institutions.count());
    totalGrup = await withPrismaRetry((db) => db.groups.count());
    totalUser = await withPrismaRetry((db) => db.users.count());
  } catch (error) {
    console.error("Gagal mengambil data institusi:", error);
  }

  return (
    <InstitusiClient 
      initialInstitutions={institutions}
      stats={{ totalInstitusi, totalGrup, totalUser }}
    />
  );
}
