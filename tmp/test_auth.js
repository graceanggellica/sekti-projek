import { prisma } from "@/lib/prisma";
import { createRouteClient } from "@/lib/supabaseRouteClient";

async function test() {
    console.log("Starting test...");
    try {
        const supabase = await createRouteClient();
        console.log("Created supabase client");
        const { data: { user } } = await supabase.auth.getUser();
        console.log("User:", user?.email || "null");
    } catch (err) {
        console.error("Test failed:", err.message);
    }
}

// simulate call
// test();
