export const demoUsers = [];

export function getDemoUserById(id) {
  return demoUsers.find((user) => user.id === id) || null;
}

export function getDemoUserByEmail(email) {
  return demoUsers.find((user) => user.email === email) || null;
}

export function addDemoUser(user) {
  demoUsers.push(user);
}
