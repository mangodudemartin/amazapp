import { app, type HttpRequest, type HttpResponseInit, InvocationContext } from '@azure/functions';
import { syncBatchSchema } from '@amazapp/contracts';
import { authenticate, allowed } from './auth.js';
import { syncOperations } from './repository.js';
app.http('syncOperations', {
  methods: ['POST'],
  route: 'v1/sync/operations',
  authLevel: 'anonymous',
  handler: async (request, context) => syncHandler(request, context),
});
app.http('authSession', {
  methods: ['GET'],
  route: 'v1/auth/session',
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      const user = await authenticate(request);
      return { jsonBody: { allowed: allowed(user.email), email: user.email } };
    } catch {
      return { status: 401, jsonBody: { error: 'Authentication required' } };
    }
  },
});
app.http('syncStatus', {
  methods: ['GET'],
  route: 'v1/sync/status',
  authLevel: 'anonymous',
  handler: async (request) => {
    try {
      const user = await authenticate(request);
      return {
        jsonBody: {
          accountAllowed: allowed(user.email),
          service: 'azure-functions',
          databaseConfigured: Boolean(process.env.SQL_CONNECTION_STRING),
        },
      };
    } catch {
      return { status: 401, jsonBody: { error: 'Authentication required' } };
    }
  },
});
async function syncHandler(
  request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> {
  try {
    const user = await authenticate(request);
    if (!allowed(user.email))
      return { status: 403, jsonBody: { error: 'Account not allowlisted' } };
    const parsed = syncBatchSchema.safeParse(await request.json());
    if (!parsed.success) return { status: 400, jsonBody: { error: 'Invalid payload' } };
    const results = await syncOperations(
      user.subject,
      user.email,
      parsed.data.installationId,
      parsed.data.operations,
    );
    return { jsonBody: { results } };
  } catch (error) {
    context.error('Sync request failed', { error: error instanceof Error ? error.name : 'Error' });
    const status = (error as { status?: number }).status ?? 401;
    return {
      status,
      jsonBody: {
        error: status === 403 ? 'Account not allowlisted' : 'Sync request could not be completed',
      },
    };
  }
}
