import {
  type ListQuery,
  type Problem,
  idSchema,
  listQuerySchema,
  listResponseSchema,
  problemSchema,
} from '@app/contracts';
import {
  Body,
  Controller,
  Get,
  type INestApplication,
  Module,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import committed from '../openapi.json' with { type: 'json' };
import { Public } from './access/access.js';
import { createApp } from './app.js';
import { decodeCursor, encodeCursor } from './http/cursor.js';
import { Endpoint } from './http/endpoint.js';
import { openApiDocument } from './http/openapi.js';
import { listRoutes } from './http/routes.js';
import { failOnMismatch, neverLimited } from './test-setup.js';

const thingId = '0190a8c0-1111-7000-8000-000000000001';
const thingSchema = z.object({ id: idSchema, name: z.string(), notes: z.string().nullable() });
const thingParamsSchema = z.object({ id: idSchema });
const createThingSchema = z.object({ name: z.string().min(1) });

/** What `GET /v1/things/:id` answers, when a test sets it. */
let answer: unknown;
const goodThing = { id: thingId, name: 'Radio', notes: null };

/** Endpoints that exist only in this test. */
@Controller('things')
@Public()
class ThingsController {
  @Get()
  @Endpoint({ query: listQuerySchema, response: listResponseSchema(thingSchema) })
  list(@Query() query: ListQuery) {
    if (query.cursor !== undefined) decodeCursor(query.cursor, z.string());
    return { data: [goodThing], nextCursor: encodeCursor({ sortKey: 'Radio', id: thingId }) };
  }

  @Get(':id')
  @Endpoint({ params: thingParamsSchema, response: thingSchema })
  read(@Param() params: z.infer<typeof thingParamsSchema>) {
    return answer ?? { ...goodThing, id: params.id };
  }

  @Post()
  @Endpoint({ body: createThingSchema, response: thingSchema })
  create(@Body() body: z.infer<typeof createThingSchema>) {
    return { ...goodThing, name: body.name };
  }

  @Post('unbound')
  @Endpoint({ response: thingSchema })
  unbound(@Body() body: unknown) {
    return { ...goodThing, name: String(body) };
  }
}

@Module({ controllers: [ThingsController] })
class ThingsModule {}

@Controller('forgotten')
@Public()
class ForgottenController {
  @Get()
  read() {
    return {};
  }
}

@Module({ controllers: [ForgottenController] })
class ForgottenModule {}

let app: NestExpressApplication | undefined;

async function start(...imports: (typeof ThingsModule)[]) {
  const logs: string[] = [];
  app = await createApp(
    { WEB_ORIGINS: 'https://app.example.test' },
    { imports, logSink: (line) => logs.push(line), countHit: neverLimited },
  );
  await app.listen(0);
  return { app, url: await app.getUrl(), logs };
}

afterEach(async () => {
  await app?.close();
  app = undefined;
  answer = undefined;
});

const undeclared = (running: INestApplication) =>
  listRoutes(running)
    .filter((route) => route.schemas?.response === undefined)
    .map((route) => `${route.method} ${route.path}`);

/** The routes Express really serves, whatever our own list says. */
function servedRoutes(running: NestExpressApplication): string[] {
  const express = running.getHttpAdapter().getInstance() as unknown as {
    router: { stack: { route?: { path: string; methods: Record<string, boolean> } }[] };
  };
  return express.router.stack.flatMap(({ route }) => {
    const methods = Object.keys(route?.methods ?? {});
    // An endpoint has one method; an entry for all of them is Nest's own, for an unprefixed path.
    return methods.length === 1 ? [`${methods[0]?.toUpperCase()} ${route?.path}`] : [];
  });
}

async function problemOf(response: Response): Promise<Problem> {
  return problemSchema.parse(await response.json());
}

const post = (url: string, body: unknown) =>
  fetch(url, { method: 'POST', body: JSON.stringify(body) });

describe('R0-14 endpoints declare their schemas', () => {
  it('R0-14.AC1 every route of the API has a response schema', async () => {
    const { app: running } = await start();
    expect(listRoutes(running).length).toBeGreaterThan(0);
    expect(undeclared(running)).toEqual([]);
  });

  it('R0-14.AC1 a route without the decorator is named', async () => {
    const { app: running } = await start(ThingsModule, ForgottenModule);
    expect(undeclared(running)).toEqual(['GET /v1/forgotten']);
  });

  it('R0-14.AC1 the route list holds every route the server serves', async () => {
    const { app: running } = await start(ThingsModule, ForgottenModule);
    const listed = listRoutes(running).map((route) => `${route.method} ${route.path}`);
    expect(listed).toContain('GET /v1/things/:id');
    expect(listed.sort()).toEqual(servedRoutes(running).sort());
  });

  it('R0-14.AC1 the declared request schemas validate the body, query and params', async () => {
    const { url } = await start(ThingsModule);

    const created = await post(`${url}/v1/things`, { name: 'Torch' });
    expect(created.status).toBe(201);
    expect(await created.json()).toEqual({ ...goodThing, name: 'Torch' });

    const badBody = await post(`${url}/v1/things`, { name: '', isAdmin: true });
    expect(badBody.status).toBe(422);
    expect((await problemOf(badBody)).code).toBe('validation_failed');

    const badParam = await fetch(`${url}/v1/things/K7QX3M-SH-000482`);
    expect(badParam.status).toBe(400);
    expect((await problemOf(badParam)).issues?.map((issue) => issue.field)).toEqual(['id']);

    const badQuery = await fetch(`${url}/v1/things?limit=201`);
    expect(badQuery.status).toBe(400);
    expect((await problemOf(badQuery)).issues?.map((issue) => issue.field)).toEqual(['limit']);
  });

  it('R0-14.AC1 a handler cannot read input its endpoint did not declare', async () => {
    const { url, logs } = await start(ThingsModule);
    const response = await post(`${url}/v1/things/unbound`, { anything: true });
    expect(response.status).toBe(500);
    expect(logs.join('\n')).toContain('ThingsController.unbound');
  });
});

describe('R0-14 response check', () => {
  it('R0-14.AC2 a response that matches passes and is sent as it is', async () => {
    const { url, logs } = await start(ThingsModule);
    const response = await fetch(`${url}/v1/things/${thingId}`);
    expect(await response.json()).toEqual(goodThing);
    expect(failOnMismatch).not.toThrow();
    expect(logs.join('\n')).not.toContain('"level":"error"');
  });

  it('R0-14.AC2 a mismatch is logged as an error with the path and field, and still sent', async () => {
    const { url, logs } = await start(ThingsModule);
    answer = { id: thingId, name: 7, notes: null };
    const response = await fetch(`${url}/v1/things/${thingId}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(answer);
    const errors = logs
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .filter((entry) => entry['level'] === 'error');
    expect(errors).toEqual([
      expect.objectContaining({
        route: 'GET /v1/things/:id',
        issues: [expect.objectContaining({ field: 'name' })],
        requestId: response.headers.get('x-request-id'),
      }),
    ]);
    expect(failOnMismatch).toThrow(/GET \/v1\/things\/:id.*name/);
  });

  it('R0-14.AC2 a field the schema does not declare is a mismatch, and is not sent', async () => {
    const { url } = await start(ThingsModule);
    answer = { ...goodThing, payRate: 1550 };
    const response = await fetch(`${url}/v1/things/${thingId}`);

    expect(await response.json()).toEqual(goodThing);
    expect(failOnMismatch).toThrow(/GET \/v1\/things\/:id.*payRate/);
  });

  // `it.fails` passes only if the test fails, which here the shared afterEach must do.
  it.fails('R0-14.AC2 a mismatch fails the test it happens in', async () => {
    const { url } = await start(ThingsModule);
    answer = { id: thingId, name: 7, notes: null };
    await fetch(`${url}/v1/things/${thingId}`);
  });
});

describe('R0-14 cursors', () => {
  it('R0-14.AC4 a cursor is opaque and gives back the sort key and id', () => {
    const position = { sortKey: '2027-03-28T00:30:00Z', id: thingId };
    const cursor = encodeCursor(position);
    expect(cursor).toMatch(/^[\w.-]+$/);
    expect(cursor).not.toContain(thingId);
    expect(decodeCursor(cursor, z.string())).toEqual(position);
  });

  it('R0-14.AC4 a tampered cursor answers 400 bad_request', async () => {
    const { url } = await start(ThingsModule);
    const page = (await (await fetch(`${url}/v1/things`)).json()) as { nextCursor: string };
    const list = (cursor: string) => fetch(`${url}/v1/things?cursor=${cursor}`);
    expect((await list(page.nextCursor)).status).toBe(200);

    const changed = [...page.nextCursor].map(
      (letter, index, all) =>
        all.slice(0, index).join('') + (letter === 'A' ? 'B' : 'A') + all.slice(index + 1).join(''),
    );
    for (const cursor of [...changed, page.nextCursor.slice(0, -1), 'x', '.', '']) {
      const response = await list(cursor);
      expect(response.status, cursor).toBe(400);
      const problem = await problemOf(response);
      expect(problem.code).toBe('bad_request');
      expect(problem.issues?.map((issue) => issue.field)).toEqual(['cursor']);
    }
  });

  it('R0-14.AC4 a cursor from a list sorted by another kind of value is refused', () => {
    const cursor = encodeCursor({ sortKey: 7, id: thingId });
    expect(() => decodeCursor(cursor, z.string())).toThrow('bad_request');
  });
});

describe('R0-14 OpenAPI document', () => {
  it('R0-14.AC6 describes each route from its schemas', async () => {
    const { app: running } = await start(ThingsModule);
    const document = openApiDocument(listRoutes(running));

    expect(document.openapi).toMatch(/^3\.1\./);
    // The product's own paths are in the committed document, below.
    expect(Object.keys(document.paths).filter((path) => /health|things/.test(path))).toEqual([
      '/health',
      '/health/ready',
      '/v1/things',
      '/v1/things/{id}',
      '/v1/things/unbound',
    ]);
    expect(document.paths['/v1/things']).toMatchObject({
      get: {
        parameters: [
          {
            name: 'limit',
            in: 'query',
            required: false,
            schema: { type: 'integer', default: 50, maximum: 200 },
          },
          { name: 'cursor', in: 'query', required: false, schema: { type: 'string' } },
        ],
        responses: {
          200: {
            content: { 'application/json': { schema: { required: ['data', 'nextCursor'] } } },
          },
        },
      },
      post: {
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { required: ['name'], additionalProperties: false } },
          },
        },
        responses: {
          201: { content: { 'application/json': { schema: { type: 'object' } } } },
          default: {
            content: {
              'application/problem+json': { schema: { properties: { code: { type: 'string' } } } },
            },
          },
        },
      },
    });
    expect(document.paths['/v1/things/{id}']).toMatchObject({
      get: { parameters: [{ name: 'id', in: 'path', required: true }] },
    });
  });

  it('R0-14.AC6 the committed openapi.json is the one the schemas give (run pnpm build)', async () => {
    const { app: running } = await start();
    expect(committed).toEqual(JSON.parse(JSON.stringify(openApiDocument(listRoutes(running)))));
  });
});
