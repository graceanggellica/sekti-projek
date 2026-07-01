// src/lib/roles.js
export const ROLES = {
  ADMIN: 'admin',
  DOSEN: 'dosen',
  MAHASISWA: 'mahasiswa'
};

export const checkRole = (userRole, allowedRoles) => {
  return allowedRoles.includes(userRole);
};

