const TOKEN_KEY = 'story_app_token';
const USER_KEY = 'story_app_user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isLoggedIn() {
  return !!getToken();
}

export function setUserName(name) {
  localStorage.setItem(USER_KEY, name);
}

export function getUserName() {
  return localStorage.getItem(USER_KEY) || 'User';
}
