// src/components/CreateCourseButton.jsx
"use client";
import { useUser } from "@/lib/auth";

export default function CreateCourseButton() {
  const { user } = useUser();

  if (!user?.role || !checkRole(users.role, [ROLES.ADMIN, ROLES.DOSEN])) {
    return null;
  }

  return <button>Create Course</button>;
}
