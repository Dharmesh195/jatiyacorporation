// Who may do what. Kept as data so a page can ask instead of hard-coding a role name.
// Client-safe: no node: or next/ imports.

export const ROLES = ['admin', 'consultant', 'support'];

const PERMISSIONS = {
  admin:      ['applications', 'applications:write', 'requests', 'requests:write',
               'members', 'members:write', 'cards:write', 'updates', 'updates:write',
               'staff', 'export'],
  consultant: ['applications', 'applications:write', 'requests',
               'members', 'cards:write', 'export'],
  support:    ['applications', 'requests', 'requests:write', 'members'],
};

export const can = (role, action) => PERMISSIONS[role]?.includes(action) ?? false;

export const ROLE_LABEL = {
  admin: 'Administrator',
  consultant: 'Consultant',
  support: 'Support',
};

// Drives the admin nav; each entry is hidden unless the role has the permission.
export const ADMIN_NAV = [
  ['/admin', 'Overview', null],
  ['/admin/applications', 'Applications', 'applications'],
  ['/admin/requests', 'Requests', 'requests'],
  ['/admin/members', 'Members', 'members'],
  ['/admin/updates', 'Updates', 'updates'],
  ['/admin/staff', 'Staff', 'staff'],
];

// Allowed status transitions. An arbitrary status cannot be posted in.
export const APPLICATION_STATUSES = [
  'new', 'in_review', 'contacted', 'guidance_sent', 'closed', 'rejected',
];
export const REQUEST_STATUSES = ['open', 'in_progress', 'waiting', 'resolved', 'closed'];
