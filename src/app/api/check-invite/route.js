// src/app/api/check-invite/route.js
import { supabaseServer } from "@/lib/supabaseServer";

export async function POST(req) {
    try {
        const { code } = await req.json();

        if (!code || !code.trim()) {
            return new Response(JSON.stringify({ valid: false, message: "Kode tidak boleh kosong" }), { status: 400 });
        }

        const { data, error } = await supabaseServer
            .from("groups")
            .select("id, name, class_type, institution_id, institutions(name)")
            .eq("invite_code", code.trim())
            .single();

        if (error || !data) {
            return new Response(JSON.stringify({ valid: false, message: "Kode tidak terdaftar" }), { status: 200 });
        }

        return new Response(JSON.stringify({
            valid: true,
            groupId: data.id,
            groupName: data.name,
            classType: data.class_type || null,
            institutionName: data.institutions?.name || "",
        }), { status: 200 });

    } catch (err) {
        return new Response(JSON.stringify({ valid: false, message: "Terjadi kesalahan server" }), { status: 500 });
    }
}

