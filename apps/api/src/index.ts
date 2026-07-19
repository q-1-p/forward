export type Env = {
  DB: D1Database;
};

export default {
  async fetch(): Promise<Response> {
    return new Response("OK");
  },
} satisfies ExportedHandler<Env>;
