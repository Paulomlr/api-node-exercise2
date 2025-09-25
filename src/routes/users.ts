import { FastifyInstance } from "fastify";
import { randomUUID } from "crypto";
import { knex } from "../database/knex";

export async function usersRoutes(app: FastifyInstance) {
  app.post("/users", async (request, reply) => {
    const { name } = request.body as { name: string };
    if (!name) return reply.status(400).send({ error: "name required" });

    const id = randomUUID();
    await knex("users").insert({ id, name });

    reply.setCookie("sessionId", id, {
      path: "/",
      httpOnly: true,
      sameSite: "lax"
    });

    return reply.status(201).send({ id, name });
  });
}
