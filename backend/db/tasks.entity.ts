import { Entity, Column, PrimaryGeneratedColumn, ManyToOne } from "typeorm";
import { Projects } from "./projects.entity";
import { Client } from "./clients.entity";

export type TaskStatus = "In progress" | "To do" | "Completed";
export type TaskPriority = "High" | "Medium" | "Low";

@Entity()
export class Tasks {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar" })
  title!: string;

  @Column({ type: "text", nullable: true })
  description!: string | null;

  @Column({ type: "varchar", default: "To do" })
  status!: TaskStatus;

  @Column({ type: "varchar", default: "Medium" })
  priority!: TaskPriority;

  @Column({ type: "varchar", default: "" })
  due!: string;

  @Column({ type: "varchar", default: "" })
  assignee!: string;

  @ManyToOne(() => Projects, { onDelete: "SET NULL", nullable: true })
  project?: Projects | null;

  @ManyToOne(() => Client, { onDelete: "SET NULL", nullable: true })
  client?: Client | null;

  @Column({ type: "integer", nullable: true, name: "ownerId" })
  userId!: number | null;
}
