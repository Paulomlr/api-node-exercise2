import type { Knex } from "knex";


export async function up(knex: Knex): Promise<void> {
    await knex.schema.createTable("meals", (table) => {
        table.uuid("id").primary();
        table.uuid("user_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
        table.string("name").notNullable();
        table.text("description").nullable();
        table.timestamp("date_time").notNullable();
        table.boolean("is_diet").notNullable();
        table.timestamps(true, true);
    });
}


export async function down(knex: Knex): Promise<void> {
    await knex.schema.dropTableIfExists("meals");
}

