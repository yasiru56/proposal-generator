import type { Proposal } from "./proposal";

/** Minimal typed schema for the Supabase client.
 *  Mirrors `supabase/schema.sql`. The `Relationships` / empty-record members
 *  are required for the client to satisfy postgrest-js's `GenericSchema`
 *  constraint (otherwise query/insert types collapse to `never`). */
export type Database = {
  public: {
    Tables: {
      proposals: {
        Row: Proposal;
        Insert: Partial<Proposal> &
          Pick<Proposal, "user_id" | "public_id" | "title" | "content">;
        Update: Partial<Proposal>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
