import { Entity, Column, PrimaryGeneratedColumn, ManyToOne } from "typeorm";
import { Client } from "./clients.entity";
import { Projects } from "./projects.entity";

export type InvoiceStatus = "Draft" | "Pending" | "Partially Paid" | "Paid" | "Overdue";

@Entity()
export class Invoices {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar" })
  invoiceNumber!: string;

  @Column({ type: "real" })
  amount!: number;

  @Column({ type: "real", default: 0 })
  paidAmount!: number;

  @Column({ type: "varchar", default: "" })
  issueDate!: string;

  @Column({ type: "varchar", default: "" })
  dueDate!: string;

  @Column({ type: "varchar", default: "Pending" })
  status!: InvoiceStatus;

  @ManyToOne(() => Client, { onDelete: "SET NULL", nullable: true })
  client?: Client | null;

  @ManyToOne(() => Projects, { onDelete: "SET NULL", nullable: true })
  project?: Projects | null;

  @Column({ type: "integer", nullable: true, name: "ownerId" })
  userId!: number | null;
}
