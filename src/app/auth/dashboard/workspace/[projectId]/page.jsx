"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

export default function WorkspaceProjectRedirectPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = Array.isArray(params?.projectId) ? params.projectId[0] : params?.projectId;

  useEffect(() => {
    if (!projectId) return;
    router.replace(`/auth/dashboard/workspace/editor?projectId=${projectId}`);
  }, [projectId, router]);

  return null;
}
