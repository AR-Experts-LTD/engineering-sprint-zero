export const roleNames = { EMPLOYEE: 'Employee', AGENT: 'Support agent', ADMIN: 'Administrator' } as const;
export const statusNames = { OPEN: 'Open', IN_PROGRESS: 'In progress', RESOLVED: 'Resolved' } as const;
export const priorityNames = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High' } as const;
export type Role = keyof typeof roleNames;
export type Status = keyof typeof statusNames;
export type Priority = keyof typeof priorityNames;

export interface Person {
  id: string;
  name: string;
}
export interface User extends Person {
  email: string;
  role: Role;
}
export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  requester: Person;
  assignee: Person | null;
  createdAt: string;
  updatedAt: string;
}
export interface TicketComment {
  id: string;
  body: string;
  author: Person;
  createdAt: string;
}
export interface TicketDetail {
  ticket: Ticket;
  comments: TicketComment[];
}
export interface DashboardCounts {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  unassigned: number;
}
