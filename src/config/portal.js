/**
 * Central configuration constants for MRDU Portal (CampusEvents).
 */
export const PORTAL_CONFIG = {
  appName: 'MRDU Portal',
  subName: 'CampusEvents',
  collegeEmailDomain: 'mrdu.edu.in',
  enforceCollegeDomain: import.meta.env.VITE_ENFORCE_COLLEGE_DOMAIN === 'true',
  categories: ['Technical', 'Cultural', 'Sports', 'Workshops', 'Clubs'],
  hostTypes: ['Club', 'Department', 'Student Body', 'Faculty'],
  academicYears: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / Masters', 'PhD'],
  departments: [
    'Computer Science & Engineering (CSE)',
    'AI & Data Science',
    'Electronics & Communication (ECE)',
    'Electrical & Electronics (EEE)',
    'Mechanical Engineering',
    'Civil Engineering',
    'Information Technology (IT)',
    'Business Administration (MBA)',
    'Management Studies',
    'Sciences & Humanities',
    'Other',
  ],
};

export const ROLES = {
  STUDENT: 'student',
  HOST_PENDING: 'host_pending',
  HOST: 'host',
  ADMIN: 'admin',
};

export function getHomeRouteForRole(role) {
  switch (role) {
    case ROLES.HOST:
      return '/host/dashboard';
    case ROLES.HOST_PENDING:
      return '/host/pending';
    case ROLES.ADMIN:
      return '/admin';
    case ROLES.STUDENT:
    default:
      return '/student/dashboard';
  }
}
