declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    QUIZ_STATS_OWNER_EMAIL?: string;
    BUCKET?: R2Bucket;
  }
}
