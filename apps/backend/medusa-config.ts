import { loadEnv, defineConfig, MedusaError } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

if (process.env.NODE_ENV === "production") {
  const requiredProductionConfiguration = [
    "DATABASE_URL",
    "JWT_SECRET",
    "COOKIE_SECRET",
    "PAYSTACK_SECRET_KEY",
    "SUPABASE_URL",
  ];
  const missingConfiguration = requiredProductionConfiguration.filter(
    (name) => !process.env[name],
  );

  if (missingConfiguration.length > 0) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Missing required production configuration: ${missingConfiguration.join(", ")}`,
    );
  }
  if (!process.env.SUPABASE_URL?.startsWith("https://")) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "SUPABASE_URL must use HTTPS in production");
  }
  if (!process.env.SUPABASE_PUBLISHABLE_KEY && !process.env.SUPABASE_ANON_KEY) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "SUPABASE_PUBLISHABLE_KEY or SUPABASE_ANON_KEY is required in production",
    );
  }
  for (const name of ["JWT_SECRET", "COOKIE_SECRET", "PAYSTACK_SECRET_KEY"]) {
    if ((process.env[name] || "").length < 32) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `${name} must be at least 32 characters in production`);
    }
  }
  for (const name of ["STORE_CORS", "ADMIN_CORS", "AUTH_CORS"]) {
    if (!process.env[name] || process.env[name]!.includes("localhost") || process.env[name]!.includes("docs.medusajs.com")) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `${name} must contain only deployed origins in production`);
    }
  }
  if (!process.env.PAYSTACK_CALLBACK_URL?.startsWith("https://")) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "PAYSTACK_CALLBACK_URL must use HTTPS in production");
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
