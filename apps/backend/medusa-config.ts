import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

if (process.env.NODE_ENV === "production") {
  const requiredProductionSecrets = [
    "DATABASE_URL",
    "JWT_SECRET",
    "COOKIE_SECRET",
    "PAYSTACK_SECRET_KEY",
  ];
  const missingSecrets = requiredProductionSecrets.filter(
    (name) => !process.env[name],
  );

  if (missingSecrets.length > 0) {
    throw new Error(
      `Missing required production configuration: ${missingSecrets.join(", ")}`,
    );
  }
}

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    }
  },
  modules: [
    {
      resolve: "./src/modules/booking",
    },
    {
      resolve: "./src/modules/service",
    },
    {
      resolve: "./src/modules/commerce",
    },
    {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/file-s3",
            id: "supabase",
            options: {
              file_url: process.env.SUPABASE_S3_FILE_URL,
              access_key_id: process.env.SUPABASE_S3_ACCESS_KEY_ID,
              secret_access_key: process.env.SUPABASE_S3_SECRET_ACCESS_KEY,
              region: process.env.SUPABASE_S3_REGION,
              bucket: process.env.SUPABASE_S3_BUCKET,
              endpoint: process.env.SUPABASE_S3_ENDPOINT,
              additional_client_config: {
                forcePathStyle: true,
              },
            },
          },
        ],
      },
    },
  ],
})
