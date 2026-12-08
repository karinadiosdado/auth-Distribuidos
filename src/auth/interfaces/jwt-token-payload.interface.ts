import { JwtPayload } from './jwt-payload.interface.js';

export interface JwtTokenPayload extends JwtPayload {
  sub: string;
  iat: number;
  exp: number;
}