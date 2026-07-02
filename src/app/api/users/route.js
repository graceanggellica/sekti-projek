// src/app/api/users/route.js
import { supabaseServer } from "@/lib/supabaseServer";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";

export async function POST(req) {
  try {
    const {
      name,
      email,
      password,
      role,
      invitationCode,
      group_id,
      github,
      nim,
      major,
      semester,
      className,
      faculty,
      phone,
      nidn,
      jabatan,
      departemen,
    } = await req.json();

    // === VALIDASI KODE INVITATION (dari tabel groups yang baru) ===
    if (!invitationCode || !invitationCode.trim()) {
      return new Response(JSON.stringify({ error: "Kode invitation wajib diisi" }), { status: 400 });
    }

    // Cek kode invitation di tabel groups
    const { data: groupData, error: groupError } = await supabaseServer
      .from("groups")
      .select("id, name, class_type, institution_id, institutions(name)")
      .eq("invite_code", invitationCode.trim())
      .single();

    if (groupError || !groupData) {
      return new Response(JSON.stringify({ error: "Kode invitation tidak valid atau tidak terdaftar. Hubungi admin." }), { status: 400 });
    }

    const resolvedGroupId = groupData.id;
    // Ambil class_type dari grup (IT / DS / null)
    const groupClassType = groupData.class_type || null;

    // === VALIDASI INPUT ===
    if (!name || name.trim().length < 3) {
      return new Response(JSON.stringify({ error: "Nama minimal 3 karakter" }), { status: 400 });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return new Response(JSON.stringify({ error: "Email tidak valid" }), { status: 400 });
    }
    if (!password || password.length < 6) {
      return new Response(JSON.stringify({ error: "Password minimal 6 karakter" }), { status: 400 });
    }
    if (!role || !["mahasiswa", "dosen"].includes(role)) {
      return new Response(JSON.stringify({ error: "Role tidak valid" }), { status: 400 });
    }
    if (role === "mahasiswa" && (!nim || !nim.trim())) {
      return new Response(JSON.stringify({ error: "NIM wajib diisi untuk mahasiswa" }), { status: 400 });
    }
    if (role === "dosen" && (!nidn || !nidn.trim())) {
      return new Response(JSON.stringify({ error: "NIDN wajib diisi untuk dosen" }), { status: 400 });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 1) Buat user di Supabase Auth
    const { data: authData, error: authError } = await supabaseServer.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (authError) {
      return new Response(JSON.stringify({ error: authError.message }), { status: 400 });
    }

    // 2) Simpan data ke database via Prisma
    try {
      await prisma.$transaction(async (tx) => {
        // Simpan user + group_id yang baru
        await tx.users.create({
          data: {
            id: authData.user.id,
            name,
            email,
            password: hashedPassword,
            role: role === "dosen" ? "DOSEN" : role === "admin" ? "ADMIN" : "MAHASISWA",
            // Kelas otomatis diambil dari group (kode invitation)
            kelas: role === "mahasiswa" ? groupClassType : null,
            github: role === "mahasiswa" ? github || null : null,
            group_id: resolvedGroupId,
          },
        });

        // Detail mahasiswa
        if (role === "mahasiswa" && nim) {
          await tx.mahasiswa.create({
            data: {
              nim,
              user_id: authData.user.id,
              major: major || null,
              semester: semester !== undefined && semester !== null ? Number(semester) : null,
              // className otomatis dari kode invitation (IT/DS)
              className: groupClassType,
              faculty: faculty || null,
              phone: phone || null,
            },
          });
        }

        // Detail dosen
        if (role === "dosen" && nidn) {
          await tx.dosen.create({
            data: {
              nidn,
              user_id: authData.user.id,
              jabatan: jabatan || null,
              departemen: departemen || null,
              phone: phone || null,
            },
          });
        }
      });
    } catch (dbErr) {
      // Kalau DB gagal, hapus akun Auth supaya tidak orphan
      try {
        await supabaseServer.auth.admin.deleteUser(authData.user.id);
      } catch { }

      const code = dbErr?.code || dbErr?.meta?.target;
      if (code === "P2002") {
        return new Response(JSON.stringify({ error: "Data sudah terdaftar (email/nim/nidn sudah dipakai)" }), { status: 400 });
      }
      return new Response(JSON.stringify({ error: dbErr?.message || "Gagal simpan ke database" }), { status: 500 });
    }

    return new Response(
      JSON.stringify({
        message: "Registrasi berhasil",
        user: { id: authData.user.id, email: authData.user.email },
        group: { id: groupData.id, name: groupData.name },
      }),
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/users error:", err);
    return new Response(JSON.stringify({ error: "Terjadi kesalahan server" }), { status: 500 });
  }
}

