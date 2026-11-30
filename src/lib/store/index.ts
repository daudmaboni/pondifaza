import "server-only";
import { DEMO_MODE } from "../config";
import { mockStore } from "./mock";
import { supabaseStore } from "./supabase";
import type { Store } from "./types";

export function getStore(): Store {
  return DEMO_MODE ? mockStore : supabaseStore;
}

export type { Store } from "./types";
