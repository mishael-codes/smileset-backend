import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { supabaseCustomerAuth } from "../utils/supabase-customer-auth";

describe("supabaseCustomerAuth", () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const previousAnonKey = process.env.SUPABASE_ANON_KEY;

  beforeEach(() => {
    process.env.SUPABASE_URL = "https://unit-test.supabase.co";
    process.env.SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
    delete process.env.SUPABASE_ANON_KEY;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (previousUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY;
    else process.env.SUPABASE_PUBLISHABLE_KEY = previousKey;
    if (previousAnonKey === undefined) delete process.env.SUPABASE_ANON_KEY;
    else process.env.SUPABASE_ANON_KEY = previousAnonKey;
  });

  function context(authorization?: string) {
    const req = {
      headers: authorization ? { authorization } : {},
    } as unknown as MedusaRequest & {
      auth_context?: { actor_id?: string; actor_type?: string };
    };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as unknown as MedusaResponse;
    const next = jest.fn();
    return { req, res, next };
  }

  it("allows an optional request through without an access token", async () => {
    const { req, res, next } = context();

    await supabaseCustomerAuth(false)(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("rejects a protected request without an access token", async () => {
    const { req, res, next } = context();

    await supabaseCustomerAuth(true)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("sets the customer identity from Supabase's verified user response", async () => {
    const fetch = jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: "supabase-user-id" }),
    } as Response);
    const { req, res, next } = context("Bearer customer-access-token");

    await supabaseCustomerAuth(true)(req, res, next);

    expect(fetch).toHaveBeenCalledWith(
      "https://unit-test.supabase.co/auth/v1/user",
      expect.objectContaining({
        headers: {
          apikey: "test-publishable-key",
          Authorization: "Bearer customer-access-token",
        },
      }),
    );
    expect(req.auth_context).toEqual({
      actor_id: "supabase-user-id",
      actor_type: "customer",
    });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("rejects an invalid access token without assigning an identity", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "Invalid token" }),
    } as Response);
    const { req, res, next } = context("Bearer invalid-token");

    await supabaseCustomerAuth(true)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(req.auth_context).toBeUndefined();
    expect(next).not.toHaveBeenCalled();
  });
});
