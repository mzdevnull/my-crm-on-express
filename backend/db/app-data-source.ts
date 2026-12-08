import { DataSource } from "typeorm";
import { User } from "./user.entity";
import { Client } from "./clients.entity";
import { Projects } from "./projects.entity";
import { Tasks } from "./tasks.entity";
import { Invoices } from "./invoices.entity";
import { Expenses } from "./expenses.entity";
export const myDataSource = new DataSource({
  type: "better-sqlite3",
  database: process.env.SQLITE_PATH || "database.sqlite",
  entities: [User, Client, Projects, Tasks, Invoices, Expenses],
  logging: true,
  synchronize: true,
});
