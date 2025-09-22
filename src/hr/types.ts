export type RoleKey = "employee"|"lead"|"manager"|"scheduler"|"trainer"|"payroll"|"hr.admin";
export type StationKey = "mixer"|"bench"|"proofer"|"oven"|"decor"|"pack"|"driver"|"cafe";

export interface EmployeeDoc {
  id: string;
  active: boolean;
  firstName: string; lastName: string; preferredName?: string;
  roles: RoleKey[];
  siteId: string;
  stations: StationKey[];
  skills: Partial<Record<StationKey, number>>; // 1..4
  certs: { type: string; expiry: string }[];
  wage?: { rate: number; currency: string; type: "hourly"|"salary" };
  managerId?: string;
  hireDate?: string; separationDate?: string|null;
  language?: ("en"|"es")[];
  photoUrl?: string;
}

export interface ShiftDoc {
  id: string;
  date: string; // YYYY-MM-DD
  siteId: string;
  station: StationKey;
  role: StationKey;
  start: string; // HH:mm
  end: string;   // HH:mm
  empId?: string; // assigned
  status: "assigned"|"open"|"swap-pending";
  premium?: { holiday?: boolean; overnight?: boolean };
}

export interface PTORequestDoc {
  id: string; empId: string; start: string; end: string; type: string;
  status: "pending"|"approved"|"denied"; reason?: string; approverId?: string;
}