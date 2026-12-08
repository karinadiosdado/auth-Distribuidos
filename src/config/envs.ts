import * as dotenv from 'dotenv';
import joi from 'joi';

// Loads .env from auth-ms/.env if running from productsApp root,
// or falls back to root .env
dotenv.config({ path: ['auth-ms/.env', '.env'] });

interface EnVars {
  PORT: number;
  NATS_SERVERS: string;
  DATABASE_URL:string;
  JWT_SECRET: string;
}

const envsSchema = joi
  .object<EnVars>({
    PORT: joi.number().integer().min(1).max(65535).default(3006),
    NATS_SERVERS: joi.string().required(),
    DATABASE_URL: joi.string().required(),
    JWT_SECRET: joi.string().required(),
  })
  .unknown(true);

const result = envsSchema.validate(process.env, { abortEarly: false });

if (result.error) {
  throw new Error(`Config validation error: ${result.error.message}`);
}

const envVars = result.value;

export const envs = {
  port: envVars.PORT,
   databaseUrl: envVars.DATABASE_URL,
   jwtSecret: envVars.JWT_SECRET,
  natsServers: envVars.NATS_SERVERS.split(',')
 
    .map((server) => server.trim())
    .filter((server) => server.length > 0),
} as const;
