/** Team planner and admin pages, where visitor features stay out of the way. */
export const isTeamRoute = (pathname) => /^\/(?:lpcadmin|admin|volunteers)(?:\/|$)/.test(pathname);
