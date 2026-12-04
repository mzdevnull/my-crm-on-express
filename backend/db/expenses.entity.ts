import { Entity, Column, PrimaryGeneratedColumn } from "typeorm";

export type ExpenseCategory = "Hosting" | "Software" | "Marketing" | "Salaries" | "Equipment" | "Other";
export type ExpenseStatus = "Paid" | "Pending";

@Entity()
export class Expenses {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar" })
  title!: string;

  @Column({ type: "text", nullable: true })
  description!: string | null;

  @Column({ type: "real" })
  amount!: number;

  @Column({ type: "varchar", default: "Other" })
  category!: ExpenseCategory;

  @Column({ type: "varchar", default: "" })
  date!: string;

  @Column({ type: "varchar", default: "Paid" })
  status!: ExpenseStatus;

  @Column({ type: "integer", nullable: true, name: "ownerId" })
  userId!: number | null;
}
