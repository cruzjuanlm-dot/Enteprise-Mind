import { dataMode as readDataMode, type DataMode } from "../env";
import { getMemoryRepository } from "../memory-repository";
import type { Repository } from "../repository";
import { SupabaseRepository } from "../supabase-repository";
import type { DatabaseAdapter } from "./types";

type Clients = ConstructorParameters<typeof SupabaseRepository>;

export function createDatabaseAdapter(env: NodeJS.ProcessEnv = process.env): DatabaseAdapter {
  return {
    dataMode(): DataMode {
      return readDataMode(env);
    },
    repository(clients?: { service: unknown; user: unknown }): Repository {
      if (readDataMode(env) === "memory") return getMemoryRepository();
      if (!clients) throw new Error("Supabase mode needs a service client and a user client.");
      return new SupabaseRepository(clients.service as Clients[0], clients.user as Clients[1]);
    },
  };
}
