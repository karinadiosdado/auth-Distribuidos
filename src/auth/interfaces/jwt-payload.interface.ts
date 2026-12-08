export interface JwtPayload {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  birthDate?: Date | string | null;
}