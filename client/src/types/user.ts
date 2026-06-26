export interface User {
  id: string;
  name: string;
  phone: string;
  role: {
    id: string;
    name: string;
    permissions: string;
  };
}

export interface LoginRequest {
  phone: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}
