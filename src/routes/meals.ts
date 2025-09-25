import { FastifyInstance } from "fastify";
import { randomUUID } from "crypto";
import { knex } from "../database/knex";

export async function mealsRoutes(app: FastifyInstance) {
  app.post("/meals", async (request, reply) => {
    const sessionId = (request.cookies as any)?.sessionId;
    if (!sessionId) return reply.status(401).send({ error: "Unauthorized" });

    const { name, description, date_time, is_diet } = request.body as any;
    if (!name || !date_time || typeof is_diet !== "boolean") {
      return reply.status(400).send({ error: "Missing fields" });
    }

    const id = randomUUID();
    await knex("meals").insert({
      id,
      user_id: sessionId,
      name,
      description,
      date_time,
      is_diet
    });

    return reply.status(201).send({ id });
  });

  app.put("/meals/:id", async (request, reply) => {
    const sessionId = (request.cookies as any)?.sessionId;
    if (!sessionId) return reply.status(401).send({ error: "Unauthorized" });

    const { id } = request.params as any;
    const meal = await knex("meals").where({ id }).first();
    if (!meal || meal.user_id !== sessionId) return reply.status(404).send({ error: "Not found" });

    const { name, description, date_time, is_diet } = request.body as any;
    await knex("meals").where({ id }).update({
      name,
      description,
      date_time,
      is_diet,
      updated_at: knex.fn.now()
    });

    return reply.status(200).send();
  });

  app.delete("/meals/:id", async (request, reply) => {
    const sessionId = (request.cookies as any)?.sessionId;
    if (!sessionId) return reply.status(401).send({ error: "Unauthorized" });

    const { id } = request.params as any;
    const meal = await knex("meals").where({ id }).first();
    if (!meal || meal.user_id !== sessionId) return reply.status(404).send({ error: "Not found" });

    await knex("meals").where({ id }).delete();
    return reply.status(204).send();
  });

  app.get("/meals", async (request, reply) => {
    const sessionId = (request.cookies as any)?.sessionId;
    if (!sessionId) return reply.status(401).send({ error: "Unauthorized" });

    const meals = await knex("meals").where({ user_id: sessionId }).orderBy("date_time", "desc");
    return { meals };
  });

  app.get("/meals/:id", async (request, reply) => {
    const sessionId = (request.cookies as any)?.sessionId;
    if (!sessionId) return reply.status(401).send({ error: "Unauthorized" });

    const { id } = request.params as any;
    const meal = await knex("meals").where({ id, user_id: sessionId }).first();
    if (!meal) return reply.status(404).send({ error: "Not found" });

    return { meal };
  });

  app.get("/metrics", async (request, reply) => {
    const sessionId = (request.cookies as any)?.sessionId;
    if (!sessionId) return reply.status(401).send({ error: "Unauthorized" });

    const totalRow = await knex("meals").where({ user_id: sessionId }).count<{ count: number }[]>("* as count").first();
    const insideRow = await knex("meals").where({ user_id: sessionId, is_diet: true }).count<{ count: number }[]>("* as count").first();
    const outsideRow = await knex("meals").where({ user_id: sessionId, is_diet: false }).count<{ count: number }[]>("* as count").first();

    const rows = await knex("meals").where({ user_id: sessionId }).orderBy("date_time", "asc").select("is_diet", "date_time");

    let bestSequence = 0;
    let cur = 0;
    for (const r of rows) {
      if (r.is_diet) {
        cur += 1;
        if (cur > bestSequence) bestSequence = cur;
      } else {
        cur = 0;
      }
    }

    return {
      total: Number(totalRow?.count ?? 0),
      insideDiet: Number(insideRow?.count ?? 0),
      outsideDiet: Number(outsideRow?.count ?? 0),
      bestSequence
    };
  });
}
